# Reverse Quality

Dark silver Windows desktop app concept for enhancing exported videos.

## Features
- Import video files
- Sharpening
- FPS interpolation
- Bitrate export
- Cleanup filters
- Dark UI with silver accents

## Requirements
- Node.js 18+  
- Windows for `.exe` build  
- FFmpeg is bundled via `ffmpeg-static`

## Run locally
```bash
npm install
npm start
```

## Build .exe
```bash
npm install
npm run build
```

The output `.exe` installer will be in `dist/`.

## Notes
This is a starter project. You can extend the ffmpeg filter chain or replace it with AI upscaling models later.
