import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const DATA_DIR = path.join(process.cwd(), 'data');
const VIDEOS_DIR = path.join(DATA_DIR, 'videos');
const METADATA_FILE = path.join(DATA_DIR, 'metadata.json');
const ANALYTICS_FILE = path.join(DATA_DIR, 'analytics.json');

export interface VideoMetadata {
  id: string;
  filename: string;
  createdAt: string;
  duration: number;
  size: number;
}

export interface VideoAnalytics {
  videoId: string;
  views: number;
  maxWatchedPercentage: number;
}

// Ensure directories exist
export function ensureDataDirectories() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(VIDEOS_DIR)) {
    fs.mkdirSync(VIDEOS_DIR, { recursive: true });
  }
  if (!fs.existsSync(METADATA_FILE)) {
    fs.writeFileSync(METADATA_FILE, JSON.stringify([]));
  }
  if (!fs.existsSync(ANALYTICS_FILE)) {
    fs.writeFileSync(ANALYTICS_FILE, JSON.stringify([]));
  }
}

// Metadata operations
export function getAllMetadata(): VideoMetadata[] {
  ensureDataDirectories();
  const data = fs.readFileSync(METADATA_FILE, 'utf-8');
  return JSON.parse(data);
}

export function getMetadataById(id: string): VideoMetadata | null {
  const all = getAllMetadata();
  return all.find(m => m.id === id) || null;
}

export function saveMetadata(metadata: VideoMetadata) {
  ensureDataDirectories();
  const all = getAllMetadata();
  all.push(metadata);
  fs.writeFileSync(METADATA_FILE, JSON.stringify(all, null, 2));
}

// Video file operations
export function saveVideoFile(buffer: Buffer, filename: string): string {
  ensureDataDirectories();
  const videoPath = path.join(VIDEOS_DIR, filename);
  fs.writeFileSync(videoPath, buffer);
  return videoPath;
}

export function getVideoPath(filename: string): string {
  return path.join(VIDEOS_DIR, filename);
}

export function videoExists(filename: string): boolean {
  return fs.existsSync(getVideoPath(filename));
}

// Analytics operations
export function getAllAnalytics(): VideoAnalytics[] {
  ensureDataDirectories();
  const data = fs.readFileSync(ANALYTICS_FILE, 'utf-8');
  return JSON.parse(data);
}

export function getAnalyticsById(videoId: string): VideoAnalytics | null {
  const all = getAllAnalytics();
  return all.find(a => a.videoId === videoId) || null;
}

export function initializeAnalytics(videoId: string) {
  ensureDataDirectories();
  const all = getAllAnalytics();
  if (!all.find(a => a.videoId === videoId)) {
    all.push({
      videoId,
      views: 0,
      maxWatchedPercentage: 0
    });
    fs.writeFileSync(ANALYTICS_FILE, JSON.stringify(all, null, 2));
  }
}

export function updateAnalytics(videoId: string, updates: Partial<VideoAnalytics>) {
  ensureDataDirectories();
  const all = getAllAnalytics();
  const index = all.findIndex(a => a.videoId === videoId);
  
  if (index === -1) {
    initializeAnalytics(videoId);
    return updateAnalytics(videoId, updates);
  }
  
  if (updates.views !== undefined) {
    all[index].views = updates.views;
  }
  if (updates.maxWatchedPercentage !== undefined) {
    all[index].maxWatchedPercentage = Math.max(
      all[index].maxWatchedPercentage,
      updates.maxWatchedPercentage
    );
  }
  
  fs.writeFileSync(ANALYTICS_FILE, JSON.stringify(all, null, 2));
}

export function generateVideoId(): string {
  return uuidv4();
}
