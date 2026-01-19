'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';
import { Video, VideoOff, Upload, Scissors, Loader2, Share2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Toaster } from '@/components/ui/toaster';

type RecordingState = 'idle' | 'recording' | 'stopped' | 'trimming' | 'uploading';

export default function Home() {
  const [recordingState, setRecordingState] = useState<RecordingState>('idle');
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [videoURL, setVideoURL] = useState<string>('');
  const [duration, setDuration] = useState<number>(0);
  const [trimStart, setTrimStart] = useState<number>(0);
  const [trimEnd, setTrimEnd] = useState<number>(0);
  const [shareLink, setShareLink] = useState<string>('');
  const [ffmpegLoaded, setFfmpegLoaded] = useState(false);
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);
  const ffmpegRef = useRef<FFmpeg | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    return () => {
      if (videoURL) URL.revokeObjectURL(videoURL);
    };
  }, [videoURL]);

  const loadFFmpeg = async () => {
    if (ffmpegRef.current || ffmpegLoaded) return;
    
    try {
      const ffmpeg = new FFmpeg();
      ffmpegRef.current = ffmpeg;
      
      const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd';
      await ffmpeg.load({
        coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
        wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
      });
      
      setFfmpegLoaded(true);
      toast({
        title: 'FFmpeg loaded',
        description: 'Video trimming is now available',
      });
    } catch (error) {
      console.error('Failed to load FFmpeg:', error);
      toast({
        title: 'Error',
        description: 'Failed to load video processing library',
        variant: 'destructive',
      });
    }
  };

  const startRecording = async () => {
    try {
      const displayStream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: true,
      });
      
      let audioStream: MediaStream | null = null;
      try {
        audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      } catch (e) {
        console.log('Microphone not available, continuing without it');
      }
      
      const tracks = [
        ...displayStream.getVideoTracks(),
        ...displayStream.getAudioTracks(),
      ];
      
      if (audioStream) {
        tracks.push(...audioStream.getAudioTracks());
      }
      
      const combinedStream = new MediaStream(tracks);
      
      const mediaRecorder = new MediaRecorder(combinedStream, {
        mimeType: 'video/webm;codecs=vp8,opus',
      });
      
      chunksRef.current = [];
      
      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };
      
      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        setRecordedBlob(blob);
        const url = URL.createObjectURL(blob);
        setVideoURL(url);
        setRecordingState('stopped');
        
        combinedStream.getTracks().forEach(track => track.stop());
        if (audioStream) {
          audioStream.getTracks().forEach(track => track.stop());
        }
      };
      
      mediaRecorderRef.current = mediaRecorder;
      mediaRecorder.start();
      setRecordingState('recording');
      
      toast({
        title: 'Recording started',
        description: 'Your screen is being recorded',
      });
    } catch (error) {
      console.error('Error starting recording:', error);
      toast({
        title: 'Error',
        description: 'Failed to start recording. Please grant permissions.',
        variant: 'destructive',
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      toast({
        title: 'Recording stopped',
        description: 'Your recording is ready',
      });
    }
  };

  const handleVideoLoaded = () => {
    if (videoRef.current) {
      const dur = videoRef.current.duration;
      setDuration(dur);
      setTrimStart(0);
      setTrimEnd(dur);
    }
  };

  const trimVideo = async () => {
    if (!recordedBlob || !ffmpegRef.current) {
      toast({
        title: 'Error',
        description: 'No video to trim or FFmpeg not loaded',
        variant: 'destructive',
      });
      return;
    }

    if (trimStart >= trimEnd) {
      toast({
        title: 'Invalid trim range',
        description: 'Start time must be less than end time',
        variant: 'destructive',
      });
      return;
    }

    setRecordingState('trimming');
    
    try {
      const ffmpeg = ffmpegRef.current;
      
      await ffmpeg.writeFile('input.webm', await fetchFile(recordedBlob));
      
      const duration = trimEnd - trimStart;
      await ffmpeg.exec([
        '-i', 'input.webm',
        '-ss', trimStart.toString(),
        '-t', duration.toString(),
        '-c', 'copy',
        'output.webm'
      ]);
      
      const data = await ffmpeg.readFile('output.webm');
      const buffer = data instanceof Uint8Array ? data.buffer : data as ArrayBuffer;
      const trimmedBlob = new Blob([new Uint8Array(buffer)], { type: 'video/webm' });
      
      setRecordedBlob(trimmedBlob);
      const newURL = URL.createObjectURL(trimmedBlob);
      if (videoURL) URL.revokeObjectURL(videoURL);
      setVideoURL(newURL);
      
      setRecordingState('stopped');
      toast({
        title: 'Video trimmed',
        description: 'Your video has been trimmed successfully',
      });
    } catch (error) {
      console.error('Trim error:', error);
      setRecordingState('stopped');
      toast({
        title: 'Trim failed',
        description: 'Failed to trim video. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const uploadVideo = async () => {
    if (!recordedBlob) return;
    
    setRecordingState('uploading');
    
    try {
      const formData = new FormData();
      formData.append('video', recordedBlob, 'recording.webm');
      formData.append('duration', duration.toString());
      
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData,
      });
      
      if (!response.ok) {
        throw new Error('Upload failed');
      }
      
      const data = await response.json();
      const shareURL = `${window.location.origin}/watch/${data.id}`;
      setShareLink(shareURL);
      
      setRecordingState('stopped');
      toast({
        title: 'Upload successful',
        description: 'Your video is now available for sharing',
      });
    } catch (error) {
      console.error('Upload error:', error);
      setRecordingState('stopped');
      toast({
        title: 'Upload failed',
        description: 'Failed to upload video. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const copyShareLink = () => {
    navigator.clipboard.writeText(shareLink);
    toast({
      title: 'Link copied',
      description: 'Share link copied to clipboard',
    });
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-white">Screen Recorder</h1>
          <p className="text-slate-300">Record, trim, and share your screen recordings</p>
        </div>

        <Card className="bg-slate-800/50 border-slate-700">
          <CardHeader>
            <CardTitle className="text-white">Recording Controls</CardTitle>
            <CardDescription className="text-slate-300">
              {recordingState === 'idle' && 'Click start to begin recording your screen'}
              {recordingState === 'recording' && 'Recording in progress...'}
              {recordingState === 'stopped' && 'Recording complete. Trim or upload your video.'}
              {recordingState === 'trimming' && 'Processing video...'}
              {recordingState === 'uploading' && 'Uploading video...'}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-3">
              {recordingState === 'idle' && (
                <Button onClick={startRecording} className="flex-1" size="lg">
                  <Video className="mr-2 h-5 w-5" />
                  Start Recording
                </Button>
              )}
              
              {recordingState === 'recording' && (
                <Button onClick={stopRecording} variant="destructive" className="flex-1" size="lg">
                  <VideoOff className="mr-2 h-5 w-5" />
                  Stop Recording
                </Button>
              )}
              
              {recordingState === 'stopped' && (
                <>
                  <Button onClick={startRecording} variant="outline" className="flex-1">
                    <Video className="mr-2 h-4 w-4" />
                    New Recording
                  </Button>
                  {!ffmpegLoaded && (
                    <Button onClick={loadFFmpeg} variant="secondary" className="flex-1">
                      <Scissors className="mr-2 h-4 w-4" />
                      Enable Trimming
                    </Button>
                  )}
                </>
              )}
              
              {(recordingState === 'trimming' || recordingState === 'uploading') && (
                <Button disabled className="flex-1" size="lg">
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  {recordingState === 'trimming' ? 'Trimming...' : 'Uploading...'}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {videoURL && recordingState === 'stopped' && (
          <>
            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Preview</CardTitle>
              </CardHeader>
              <CardContent>
                <video
                  ref={videoRef}
                  src={videoURL}
                  controls
                  onLoadedMetadata={handleVideoLoaded}
                  className="w-full rounded-lg"
                />
              </CardContent>
            </Card>

            {ffmpegLoaded && duration > 0 && (
              <Card className="bg-slate-800/50 border-slate-700">
                <CardHeader>
                  <CardTitle className="text-white">Trim Video</CardTitle>
                  <CardDescription className="text-slate-300">
                    Select start and end times for your video
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label className="text-white">Start Time: {formatTime(trimStart)}</Label>
                      <Slider
                        value={[trimStart]}
                        onValueChange={([value]) => setTrimStart(Math.min(value, trimEnd - 1))}
                        max={duration}
                        step={0.1}
                        className="w-full"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label className="text-white">End Time: {formatTime(trimEnd)}</Label>
                      <Slider
                        value={[trimEnd]}
                        onValueChange={([value]) => setTrimEnd(Math.max(value, trimStart + 1))}
                        max={duration}
                        step={0.1}
                        className="w-full"
                      />
                    </div>
                    
                    <div className="text-slate-300 text-sm">
                      Duration: {formatTime(trimEnd - trimStart)}
                    </div>
                  </div>
                  
                  <Button onClick={trimVideo} className="w-full">
                    <Scissors className="mr-2 h-4 w-4" />
                    Trim Video
                  </Button>
                </CardContent>
              </Card>
            )}

            <Card className="bg-slate-800/50 border-slate-700">
              <CardHeader>
                <CardTitle className="text-white">Upload & Share</CardTitle>
                <CardDescription className="text-slate-300">
                  Upload your video to get a shareable link
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {!shareLink ? (
                  <Button onClick={uploadVideo} className="w-full" size="lg">
                    <Upload className="mr-2 h-5 w-5" />
                    Upload Video
                  </Button>
                ) : (
                  <div className="space-y-3">
                    <div className="flex gap-2">
                      <Input
                        value={shareLink}
                        readOnly
                        className="bg-slate-900 text-white border-slate-700"
                      />
                      <Button onClick={copyShareLink} variant="secondary">
                        <Share2 className="h-4 w-4" />
                      </Button>
                    </div>
                    <Button
                      onClick={() => window.open(shareLink, '_blank')}
                      variant="outline"
                      className="w-full"
                    >
                      Open Watch Page
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}
      </div>
      <Toaster />
    </div>
  );
}
