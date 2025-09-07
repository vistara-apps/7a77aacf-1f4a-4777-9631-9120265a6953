import { NextRequest, NextResponse } from 'next/server';
import { analyzeJobSiteImage } from '@/lib/openai';
import { createClient } from '@/lib/supabase';
import { uploadFileToPinata } from '@/lib/pinata';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('image') as File;
    const projectId = formData.get('projectId') as string;
    const projectContext = formData.get('projectContext') as string;

    if (!file) {
      return NextResponse.json({ error: 'No image file provided' }, { status: 400 });
    }

    if (!projectId) {
      return NextResponse.json({ error: 'Project ID is required' }, { status: 400 });
    }

    // Validate file type and size
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: 'Invalid file type. Please upload JPEG, PNG, or WebP images.' },
        { status: 400 }
      );
    }

    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { error: 'File size too large. Maximum size is 10MB.' },
        { status: 400 }
      );
    }

    // Get user from session
    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Upload image to Pinata IPFS
    const pinataResponse = await uploadFileToPinata(file, {
      cidVersion: 1,
      wrapWithDirectory: false,
    }, {
      name: `job-photo-${Date.now()}`,
      keyvalues: {
        projectId,
        userId: user.id,
        type: 'job-photo',
      },
    });

    const imageUrl = `https://gateway.pinata.cloud/ipfs/${pinataResponse.IpfsHash}`;

    // Analyze the image with OpenAI
    const analysisResult = await analyzeJobSiteImage(imageUrl, projectContext);

    // Save the photo and analysis to database
    const { data: photoData, error: photoError } = await supabase
      .from('job_photos')
      .insert({
        project_id: projectId,
        image_url: imageUrl,
        ipfs_hash: pinataResponse.IpfsHash,
        analysis_data: analysisResult.analysisData,
        upload_timestamp: new Date().toISOString(),
      })
      .select()
      .single();

    if (photoError) {
      console.error('Error saving photo:', photoError);
      return NextResponse.json(
        { error: 'Failed to save photo data' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      photo: photoData,
      analysis: analysisResult.analysisData,
      suggestedItems: analysisResult.suggestedItems,
      processingTime: analysisResult.processingTime,
      imageUrl,
    });

  } catch (error) {
    console.error('Analysis error:', error);
    return NextResponse.json(
      { error: 'Failed to analyze image' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');

    if (!projectId) {
      return NextResponse.json({ error: 'Project ID is required' }, { status: 400 });
    }

    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Get all photos for the project
    const { data: photos, error } = await supabase
      .from('job_photos')
      .select('*')
      .eq('project_id', projectId)
      .order('upload_timestamp', { ascending: false });

    if (error) {
      console.error('Error fetching photos:', error);
      return NextResponse.json(
        { error: 'Failed to fetch photos' },
        { status: 500 }
      );
    }

    return NextResponse.json({ photos });

  } catch (error) {
    console.error('Error fetching analysis data:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
