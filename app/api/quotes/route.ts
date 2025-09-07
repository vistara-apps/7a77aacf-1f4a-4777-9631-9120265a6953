import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase';
import { uploadQuoteToIPFS } from '@/lib/pinata';
import { generateId } from '@/lib/utils';

export async function POST(request: NextRequest) {
  try {
    const { projectId, quoteData, items } = await request.json();

    if (!projectId || !quoteData || !items) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Generate quote ID
    const quoteId = generateId('quote');

    // Calculate totals
    const subtotal = items.reduce((sum: number, item: any) => 
      sum + (item.quantity * item.unitPrice), 0
    );
    const tax = subtotal * (quoteData.taxRate || 0) / 100;
    const total = subtotal + tax;

    const completeQuoteData = {
      ...quoteData,
      id: quoteId,
      items,
      subtotal,
      tax,
      total,
      createdAt: new Date().toISOString(),
    };

    // Upload quote to IPFS
    const ipfsResponse = await uploadQuoteToIPFS(
      completeQuoteData,
      projectId,
      quoteId
    );

    // Save quote to database
    const { data: quote, error: quoteError } = await supabase
      .from('quotes')
      .insert({
        id: quoteId,
        project_id: projectId,
        quote_data: completeQuoteData,
        ipfs_hash: ipfsResponse.IpfsHash,
        quote_status: 'draft',
        creation_timestamp: new Date().toISOString(),
      })
      .select()
      .single();

    if (quoteError) {
      console.error('Error saving quote:', quoteError);
      return NextResponse.json(
        { error: 'Failed to save quote' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      quote,
      ipfsHash: ipfsResponse.IpfsHash,
    });

  } catch (error) {
    console.error('Quote creation error:', error);
    return NextResponse.json(
      { error: 'Failed to create quote' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get('projectId');
    const quoteId = searchParams.get('quoteId');

    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (quoteId) {
      // Get specific quote
      const { data: quote, error } = await supabase
        .from('quotes')
        .select(`
          *,
          projects (
            customer_name,
            customer_contact,
            job_site_address
          )
        `)
        .eq('id', quoteId)
        .single();

      if (error) {
        console.error('Error fetching quote:', error);
        return NextResponse.json(
          { error: 'Quote not found' },
          { status: 404 }
        );
      }

      return NextResponse.json({ quote });
    }

    if (projectId) {
      // Get all quotes for project
      const { data: quotes, error } = await supabase
        .from('quotes')
        .select('*')
        .eq('project_id', projectId)
        .order('creation_timestamp', { ascending: false });

      if (error) {
        console.error('Error fetching quotes:', error);
        return NextResponse.json(
          { error: 'Failed to fetch quotes' },
          { status: 500 }
        );
      }

      return NextResponse.json({ quotes });
    }

    // Get all quotes for user
    const { data: quotes, error } = await supabase
      .from('quotes')
      .select(`
        *,
        projects (
          customer_name,
          customer_contact,
          job_site_address
        )
      `)
      .eq('projects.user_id', user.id)
      .order('creation_timestamp', { ascending: false });

    if (error) {
      console.error('Error fetching user quotes:', error);
      return NextResponse.json(
        { error: 'Failed to fetch quotes' },
        { status: 500 }
      );
    }

    return NextResponse.json({ quotes });

  } catch (error) {
    console.error('Error fetching quotes:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { quoteId, quoteData, items, status } = await request.json();

    if (!quoteId) {
      return NextResponse.json(
        { error: 'Quote ID is required' },
        { status: 400 }
      );
    }

    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const updateData: any = {};

    if (quoteData && items) {
      // Recalculate totals
      const subtotal = items.reduce((sum: number, item: any) => 
        sum + (item.quantity * item.unitPrice), 0
      );
      const tax = subtotal * (quoteData.taxRate || 0) / 100;
      const total = subtotal + tax;

      const completeQuoteData = {
        ...quoteData,
        id: quoteId,
        items,
        subtotal,
        tax,
        total,
        updatedAt: new Date().toISOString(),
      };

      updateData.quote_data = completeQuoteData;

      // Update IPFS if quote data changed
      const ipfsResponse = await uploadQuoteToIPFS(
        completeQuoteData,
        quoteData.projectId,
        quoteId
      );
      updateData.ipfs_hash = ipfsResponse.IpfsHash;
    }

    if (status) {
      updateData.quote_status = status;
    }

    // Update quote in database
    const { data: quote, error: updateError } = await supabase
      .from('quotes')
      .update(updateData)
      .eq('id', quoteId)
      .select()
      .single();

    if (updateError) {
      console.error('Error updating quote:', updateError);
      return NextResponse.json(
        { error: 'Failed to update quote' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      quote,
    });

  } catch (error) {
    console.error('Quote update error:', error);
    return NextResponse.json(
      { error: 'Failed to update quote' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const quoteId = searchParams.get('quoteId');

    if (!quoteId) {
      return NextResponse.json(
        { error: 'Quote ID is required' },
        { status: 400 }
      );
    }

    const supabase = createClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Delete quote from database
    const { error: deleteError } = await supabase
      .from('quotes')
      .delete()
      .eq('id', quoteId);

    if (deleteError) {
      console.error('Error deleting quote:', deleteError);
      return NextResponse.json(
        { error: 'Failed to delete quote' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Quote deleted successfully',
    });

  } catch (error) {
    console.error('Quote deletion error:', error);
    return NextResponse.json(
      { error: 'Failed to delete quote' },
      { status: 500 }
    );
  }
}
