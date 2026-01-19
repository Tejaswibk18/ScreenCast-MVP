'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, Calendar, Clock, Eye, TrendingUp } from 'lucide-react';
import { useParams } from 'next/navigation';

interface VideoMetadata {
  id: string;
  filename: string;
  createdAt: string;
  duration: number;
  size: number;
}

interface VideoAnalytics {
  videoId: string;
  views: number;
  maxWatchedPercentage: number;
}

export default function WatchPage() {
  const params = useParams();
  const id = params.id as string;
  
  const [metadata, setMetadata] = useState<VideoMetadata | null>(null);
  const [analytics, setAnalytics] = useState<VideoAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [viewCounted, setViewCounted] = useState(false);
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const maxWatchedRef = useRef(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const metadataRes = await fetch(`/api/videos/${id}/metadata`);
        if (!metadataRes.ok) {
          throw new Error('Video not found');
        }
        const metadataData = await metadataRes.json();
        setMetadata(metadataData);
        
        const analyticsRes = await fetch(`/api/analytics?videoId=${id}`);
        if (analyticsRes.ok) {
          const analyticsData = await analyticsRes.json();
          setAnalytics(analyticsData);
        }
      } catch (err) {
        setError('Failed to load video');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    
    if (id) {
      fetchData();
    }
  }, [id]);

  useEffect(() => {
    if (!viewCounted && metadata) {
      const incrementView = async () => {
        const currentViews = analytics?.views || 0;
        await fetch('/api/analytics', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            videoId: id,
            views: currentViews + 1,
          }),
        });
        setViewCounted(true);
        
        if (analytics) {
          setAnalytics({ ...analytics, views: currentViews + 1 });
        }
      };
      
      incrementView();
    }
  }, [metadata, id, viewCounted, analytics]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !metadata) return;

    const updateWatchPercentage = async () => {
      const currentTime = video.currentTime;
      const duration = video.duration;
      
      if (duration > 0) {
        const percentage = Math.round((currentTime / duration) * 100);
        
        if (percentage > maxWatchedRef.current) {
          maxWatchedRef.current = percentage;
          
          await fetch('/api/analytics', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              videoId: id,
              maxWatchedPercentage: percentage,
            }),
          });
        }
      }
    };

    video.addEventListener('timeupdate', updateWatchPercentage);
    video.addEventListener('ended', updateWatchPercentage);

    return () => {
      video.removeEventListener('timeupdate', updateWatchPercentage);
      video.removeEventListener('ended', updateWatchPercentage);
    };
  }, [metadata, id]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatSize = (bytes: number) => {
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(2)} MB`;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-12 w-12 animate-spin text-white mx-auto" />
          <p className="text-slate-300">Loading video...</p>
        </div>
      </div>
    );
  }

  if (error || !metadata) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center p-8">
        <Card className="bg-slate-800/50 border-slate-700 max-w-md">
          <CardHeader>
            <CardTitle className="text-white">Video Not Found</CardTitle>
            <CardDescription className="text-slate-300">
              {error || 'The video you are looking for does not exist.'}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-white">Screen Recording</h1>
          <p className="text-slate-300">Shared video playback</p>
        </div>

        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-6">
            <video
              ref={videoRef}
              src={`/api/videos/${id}`}
              controls
              className="w-full rounded-lg"
              preload="metadata"
            >
              Your browser does not support the video tag.
            </video>
          </CardContent>
        </Card>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="bg-slate-800/50 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Video Info
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Uploaded</span>
                <Badge variant="secondary" className="bg-slate-700 text-white">
                  {formatDate(metadata.createdAt)}
                </Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Duration</span>
                <Badge variant="secondary" className="bg-slate-700 text-white flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {formatDuration(metadata.duration)}
                </Badge>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">File Size</span>
                <Badge variant="secondary" className="bg-slate-700 text-white">
                  {formatSize(metadata.size)}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {analytics && (
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Analytics
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Total Views</span>
                  <Badge variant="secondary" className="bg-slate-700 text-white flex items-center gap-1">
                    <Eye className="h-3 w-3" />
                    {analytics.views}
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Max Watched</span>
                  <Badge variant="secondary" className="bg-slate-700 text-white">
                    {analytics.maxWatchedPercentage}%
                  </Badge>
                </div>
                <div className="mt-4">
                  <div className="w-full bg-slate-700 rounded-full h-2">
                    <div
                      className="bg-purple-500 h-2 rounded-full transition-all"
                      style={{ width: `${analytics.maxWatchedPercentage}%` }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
