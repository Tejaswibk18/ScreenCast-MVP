# Screen Recorder MVP

A production-ready browser-based screen recording application built with Next.js 14 App Router and TypeScript.

## 🎯 Features

### Core Functionality
- **Screen + Microphone Recording** - Capture screen, system audio, and microphone using MediaRecorder API
- **Video Trimming** - Client-side video trimming with start/end time selection using ffmpeg.wasm
- **Video Upload & Storage** - Save recordings with persistent file-based storage
- **Shareable Links** - Generate public URLs for recorded videos
- **Video Analytics** - Track view counts and watch completion percentages
- **Responsive UI** - Clean, modern interface with Tailwind CSS and shadcn/ui

## 🏗️ Architecture

```
/app
├── app/
│   ├── page.tsx                          # Main recording interface
│   ├── layout.tsx                        # Root layout
│   ├── watch/[id]/page.tsx              # Public watch page
│   └── api/
│       ├── upload/route.ts              # Video upload endpoint
│       ├── videos/[id]/route.ts         # Video streaming endpoint
│       ├── videos/[id]/metadata/route.ts # Metadata endpoint
│       └── analytics/route.ts           # Analytics tracking endpoint
├── components/
│   └── ui/                              # shadcn/ui components
├── lib/
│   └── storage.ts                       # Data persistence layer
└── data/
    ├── videos/                          # Uploaded video files
    ├── metadata.json                    # Video metadata
    └── analytics.json                   # Analytics data
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ 
- Yarn package manager

### Installation

```bash
# Install dependencies
yarn install

# Start development server
yarn dev
```

The application will be available at `http://localhost:3000`

## 📖 Usage

### Recording a Video

1. Click **"Start Recording"** on the home page
2. Select the screen/window/tab you want to record
3. Grant microphone permissions (optional)
4. Click **"Stop Recording"** when finished
5. Preview your recording

### Trimming a Video

1. After recording, click **"Enable Trimming"** to load ffmpeg.wasm
2. Use the sliders to select start and end times
3. Click **"Trim Video"** to process
4. The trimmed video replaces the original preview

### Uploading & Sharing

1. Click **"Upload Video"** to save your recording
2. Copy the generated share link
3. Share the link - it opens a public watch page

### Watching a Video

- Navigate to `/watch/{videoId}` to view any uploaded video
- Video player supports seeking and playback controls
- View counts and watch percentages are tracked automatically

## 🔌 API Endpoints

### Upload Video
```
POST /api/upload
Content-Type: multipart/form-data

Fields:
  - video: File (required) - The video file (.webm)
  - duration: number (required) - Video duration in seconds

Response:
{
  "id": "uuid",
  "shareUrl": "/watch/{id}",
  "message": "Video uploaded successfully"
}
```

### Stream Video
```
GET /api/videos/{id}
Headers:
  - Range: bytes=0-1024 (optional)

Response: 206 Partial Content (with Range) or 200 OK
Content-Type: video/webm
```

### Get Video Metadata
```
GET /api/videos/{id}/metadata

Response:
{
  "id": "uuid",
  "filename": "uuid.webm",
  "createdAt": "ISO 8601 date",
  "duration": 120.5,
  "size": 1048576
}
```

### Update Analytics
```
POST /api/analytics
Content-Type: application/json

Body:
{
  "videoId": "uuid",
  "views": 5,
  "maxWatchedPercentage": 85
}

Response: { "success": true }
```

### Get Analytics
```
GET /api/analytics?videoId={id}

Response:
{
  "videoId": "uuid",
  "views": 5,
  "maxWatchedPercentage": 85
}
```

## 🛠️ Technical Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript (strict mode)
- **Styling**: Tailwind CSS + shadcn/ui
- **Recording**: MediaRecorder API
- **Trimming**: ffmpeg.wasm
- **Storage**: File system + JSON
- **Icons**: Lucide React

## 📊 Data Storage

### Storage Structure
```
/app/data/
├── videos/           # Video files ({uuid}.webm)
├── metadata.json     # Array of video metadata objects
└── analytics.json    # Array of analytics objects
```

### Metadata Schema
```typescript
{
  id: string;           // UUID
  filename: string;     // {uuid}.webm
  createdAt: string;    // ISO 8601 timestamp
  duration: number;     // Seconds
  size: number;         // Bytes
}
```

### Analytics Schema
```typescript
{
  videoId: string;               // UUID
  views: number;                 // Total view count
  maxWatchedPercentage: number;  // 0-100
}
```

## ✨ Key Features Explained

### MediaRecorder Integration
- Captures screen + system audio via `getDisplayMedia()`
- Optionally captures microphone via `getUserMedia()`
- Records in WebM format with VP8/Opus codecs
- Handles permission errors gracefully

### Client-Side Video Trimming
- Uses ffmpeg.wasm for in-browser processing
- Lazy loads FFmpeg (only when needed)
- Preserves video quality with `-c copy` flag
- Shows loading indicator during processing

### Video Streaming
- Implements HTTP range requests for efficient streaming
- Supports seeking in video player
- Returns 206 Partial Content for range requests
- Handles full file requests with 200 OK

### Analytics Tracking
- Increments view count on page load (once per session)
- Tracks maximum watched percentage via `timeupdate` events
- Never decreases max percentage (only increases)
- Updates asynchronously without blocking playback

## 🔒 Error Handling

- Permission denied for screen/microphone
- FFmpeg loading failures
- Video upload failures
- Invalid video IDs (404 responses)
- Missing required parameters (400 responses)
- Server errors (500 responses)

## 🎨 UI/UX Features

- Beautiful gradient background (slate-900 → purple-900)
- Real-time recording status indicators
- Loading states for async operations
- Toast notifications for user feedback
- Responsive layout (mobile-friendly)
- Dark theme design

## 📈 Future Enhancements

- [ ] User authentication
- [ ] Video editing (filters, text overlays)
- [ ] Multiple video formats (MP4 export)
- [ ] Cloud storage integration (S3, etc.)
- [ ] Advanced analytics (heatmaps, drop-off points)
- [ ] Video thumbnails
- [ ] Playlist support
- [ ] Download original recordings

## 🧪 Testing

Backend API testing has been completed with 100% success rate:
- ✅ Video upload
- ✅ Video streaming with range requests
- ✅ Metadata retrieval
- ✅ Analytics tracking
- ✅ Error handling
- ✅ Data persistence

Run tests:
```bash
python /app/tests/backend_test.py
```

## 📝 License

MIT

## 🤝 Contributing

This is an MVP project. Contributions welcome!

---

Built with ❤️ using Next.js 14 + TypeScript
