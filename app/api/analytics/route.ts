import { NextRequest, NextResponse } from 'next/server';
import { updateAnalytics, getAnalyticsById } from '@/lib/storage';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { videoId, views, maxWatchedPercentage } = body;
    
    if (!videoId) {
      return NextResponse.json(
        { error: 'Video ID is required' },
        { status: 400 }
      );
    }
    
    const updates: any = {};
    if (views !== undefined) updates.views = views;
    if (maxWatchedPercentage !== undefined) {
      updates.maxWatchedPercentage = maxWatchedPercentage;
    }
    
    updateAnalytics(videoId, updates);
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Analytics update error:', error);
    return NextResponse.json(
      { error: 'Failed to update analytics' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const videoId = request.nextUrl.searchParams.get('videoId');
    
    if (!videoId) {
      return NextResponse.json(
        { error: 'Video ID is required' },
        { status: 400 }
      );
    }
    
    const analytics = getAnalyticsById(videoId);
    
    if (!analytics) {
      return NextResponse.json(
        { error: 'Analytics not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json(analytics);
  } catch (error) {
    console.error('Analytics fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch analytics' },
      { status: 500 }
    );
  }
}
