import { NextRequest, NextResponse } from 'next/server';
import { saveVideoFile, saveMetadata, initializeAnalytics, generateVideoId } from '@/lib/storage';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const videoFile = formData.get('video') as File;
    const duration = parseFloat(formData.get('duration') as string);
    
    if (!videoFile) {
      return NextResponse.json(
        { error: 'No video file provided' },
        { status: 400 }
      );
    }
    
    const videoId = generateVideoId();
    const filename = `${videoId}.webm`;
    
    const buffer = Buffer.from(await videoFile.arrayBuffer());
    saveVideoFile(buffer, filename);
    
    const metadata = {
      id: videoId,
      filename,
      createdAt: new Date().toISOString(),
      duration: duration || 0,
      size: buffer.length,
    };
    
    saveMetadata(metadata);
    initializeAnalytics(videoId);
    
    return NextResponse.json({
      id: videoId,
      shareUrl: `/watch/${videoId}`,
      message: 'Video uploaded successfully',
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Failed to upload video' },
      { status: 500 }
    );
  }
}
