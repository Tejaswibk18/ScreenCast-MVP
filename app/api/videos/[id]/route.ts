import { NextRequest, NextResponse } from 'next/server';
import { getMetadataById, getVideoPath, videoExists } from '@/lib/storage';
import fs from 'fs';
import { Readable } from 'stream';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const metadata = getMetadataById(id);
    
    if (!metadata) {
      return NextResponse.json(
        { error: 'Video not found' },
        { status: 404 }
      );
    }
    
    const videoPath = getVideoPath(metadata.filename);
    
    if (!videoExists(metadata.filename)) {
      return NextResponse.json(
        { error: 'Video file not found' },
        { status: 404 }
      );
    }
    
    const stat = fs.statSync(videoPath);
    const fileSize = stat.size;
    const range = request.headers.get('range');
    
    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = end - start + 1;
      const file = fs.createReadStream(videoPath, { start, end });
      
      return new NextResponse(Readable.toWeb(file) as any, {
        status: 206,
        headers: {
          'Content-Range': `bytes ${start}-${end}/${fileSize}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': chunksize.toString(),
          'Content-Type': 'video/webm',
        },
      });
    } else {
      const file = fs.createReadStream(videoPath);
      
      return new NextResponse(Readable.toWeb(file) as any, {
        status: 200,
        headers: {
          'Content-Length': fileSize.toString(),
          'Content-Type': 'video/webm',
        },
      });
    }
  } catch (error) {
    console.error('Video fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch video' },
      { status: 500 }
    );
  }
}
