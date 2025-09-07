import { NextRequest, NextResponse } from 'next/server';
import { FrameRequest, getFrameMessage } from '@coinbase/onchainkit/frame';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { isValid, message } = await getFrameMessage(body, {
      neynarApiKey: process.env.NEYNAR_API_KEY,
    });

    if (!isValid) {
      return NextResponse.json({ error: 'Invalid frame message' }, { status: 400 });
    }

    const buttonIndex = message.button;
    const fid = message.interactor.fid;

    // Handle different button actions
    if (buttonIndex === 1) {
      // "Generate Quote" button
      return new NextResponse(
        `<!DOCTYPE html>
        <html>
          <head>
            <meta property="fc:frame" content="vNext" />
            <meta property="fc:frame:image" content="${process.env.NEXT_PUBLIC_APP_URL}/api/frames/image/upload" />
            <meta property="fc:frame:button:1" content="Upload Photo" />
            <meta property="fc:frame:button:1:action" content="post" />
            <meta property="fc:frame:button:2" content="Back to Home" />
            <meta property="fc:frame:button:2:action" content="post" />
            <meta property="fc:frame:post_url" content="${process.env.NEXT_PUBLIC_APP_URL}/api/frames/upload" />
            <meta property="og:title" content="PhotoQuote - Upload Job Site Photo" />
            <meta property="og:description" content="Upload a photo of your job site to generate an AI-powered quote" />
          </head>
          <body>
            <h1>Upload Job Site Photo</h1>
            <p>Take a photo of your job site and upload it to get an instant AI analysis and quote.</p>
          </body>
        </html>`,
        {
          status: 200,
          headers: {
            'Content-Type': 'text/html',
          },
        }
      );
    }

    if (buttonIndex === 2) {
      // "View My Quotes" button
      return new NextResponse(
        `<!DOCTYPE html>
        <html>
          <head>
            <meta property="fc:frame" content="vNext" />
            <meta property="fc:frame:image" content="${process.env.NEXT_PUBLIC_APP_URL}/api/frames/image/quotes?fid=${fid}" />
            <meta property="fc:frame:button:1" content="View Details" />
            <meta property="fc:frame:button:1:action" content="link" />
            <meta property="fc:frame:button:1:target" content="${process.env.NEXT_PUBLIC_APP_URL}/dashboard" />
            <meta property="fc:frame:button:2" content="New Quote" />
            <meta property="fc:frame:button:2:action" content="post" />
            <meta property="fc:frame:post_url" content="${process.env.NEXT_PUBLIC_APP_URL}/api/frames/quote" />
            <meta property="og:title" content="PhotoQuote - Your Quotes" />
            <meta property="og:description" content="View and manage your PhotoQuote estimates" />
          </head>
          <body>
            <h1>Your PhotoQuote Estimates</h1>
            <p>View your recent quotes and project estimates.</p>
          </body>
        </html>`,
        {
          status: 200,
          headers: {
            'Content-Type': 'text/html',
          },
        }
      );
    }

    // Default frame (home)
    return new NextResponse(
      `<!DOCTYPE html>
      <html>
        <head>
          <meta property="fc:frame" content="vNext" />
          <meta property="fc:frame:image" content="${process.env.NEXT_PUBLIC_APP_URL}/api/frames/image/home" />
          <meta property="fc:frame:button:1" content="Generate Quote" />
          <meta property="fc:frame:button:1:action" content="post" />
          <meta property="fc:frame:button:2" content="View My Quotes" />
          <meta property="fc:frame:button:2:action" content="post" />
          <meta property="fc:frame:post_url" content="${process.env.NEXT_PUBLIC_APP_URL}/api/frames/quote" />
          <meta property="og:title" content="PhotoQuote - AI-Powered Quote Generation" />
          <meta property="og:description" content="Generate professional quotes from job site photos instantly" />
        </head>
        <body>
          <h1>PhotoQuote</h1>
          <p>Snap a photo, generate a quote. Instantly.</p>
        </body>
      </html>`,
      {
        status: 200,
        headers: {
          'Content-Type': 'text/html',
        },
      }
    );

  } catch (error) {
    console.error('Frame error:', error);
    return NextResponse.json({ error: 'Frame processing failed' }, { status: 500 });
  }
}

export async function GET() {
  // Return the initial frame
  return new NextResponse(
    `<!DOCTYPE html>
    <html>
      <head>
        <meta property="fc:frame" content="vNext" />
        <meta property="fc:frame:image" content="${process.env.NEXT_PUBLIC_APP_URL}/api/frames/image/home" />
        <meta property="fc:frame:button:1" content="Generate Quote" />
        <meta property="fc:frame:button:1:action" content="post" />
        <meta property="fc:frame:button:2" content="View My Quotes" />
        <meta property="fc:frame:button:2:action" content="post" />
        <meta property="fc:frame:post_url" content="${process.env.NEXT_PUBLIC_APP_URL}/api/frames/quote" />
        <meta property="og:title" content="PhotoQuote - AI-Powered Quote Generation" />
        <meta property="og:description" content="Generate professional quotes from job site photos instantly" />
      </head>
      <body>
        <h1>PhotoQuote</h1>
        <p>Snap a photo, generate a quote. Instantly.</p>
      </body>
    </html>`,
    {
      status: 200,
      headers: {
        'Content-Type': 'text/html',
      },
    }
  );
}
