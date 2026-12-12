const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const ffmpegPath = require('ffmpeg-static');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1100,
    minHeight: 720,
    backgroundColor: '#0a0a0a',
    title: 'Reverse Quality',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile('index.html');
  mainWindow.removeMenu();
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('pick-video', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Video auswählen',
    properties: ['openFile'],
    filters: [
      { name: 'Videos', extensions: ['mp4', 'mov', 'mkv', 'webm', 'avi'] }
    ]
  });

  if (result.canceled || !result.filePaths.length) return null;
  return result.filePaths[0];
});

ipcMain.handle('pick-output', async (_event, defaultName = 'reverse-quality-output.mp4') => {
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Speicherort auswählen',
    defaultPath: defaultName,
    filters: [{ name: 'MP4 Video', extensions: ['mp4'] }]
  });

  if (result.canceled || !result.filePath) return null;
  return result.filePath;
});

ipcMain.handle('process-video', async (event, payload) => {
  const {
    inputPath,
    outputPath,
    sharpness = 'medium',
    targetFps = 60,
    bitrate = 'high',
    cleanup = 'mild',
    motionBlur = true
  } = payload;

  if (!inputPath || !outputPath) {
    throw new Error('Input oder Output fehlt.');
  }

  if (!ffmpegPath || !fs.existsSync(ffmpegPath)) {
    throw new Error('ffmpeg-static wurde nicht gefunden.');
  }

  const bitrateMap = {
    low: '8M',
    medium: '16M',
    high: '28M',
    max: '40M'
  };

  const sharpenMap = {
    low: 'unsharp=5:5:0.35:5:5:0.0',
    medium: 'unsharp=5:5:0.70:5:5:0.0',
    high: 'unsharp=5:5:1.00:5:5:0.0',
    ultra: 'unsharp=7:7:1.20:7:7:0.0'
  };

  const cleanupMap = {
    none: '',
    mild: 'hqdn3d=1.5:1.5:6:6',
    strong: 'hqdn3d=3.0:3.0:10:10'
  };

  const filters = [];
  if (sharpness && sharpenMap[sharpness]) filters.push(sharpenMap[sharpness]);

  if (targetFps && Number(targetFps) > 0) {
    // Smooth frame interpolation for cleaner motion.
    filters.push(`minterpolate=fps=${Number(targetFps)}:mi_mode=mci:mc_mode=aobmc:vsbmc=1`);
  }

  if (cleanup && cleanupMap[cleanup]) {
    const cleanupFilter = cleanupMap[cleanup];
    if (cleanupFilter) filters.push(cleanupFilter);
  }

  if (motionBlur) {
    // Subtle smoothing of motion for cleaner movement.
    filters.push('tblend=all_mode=average');
  }

  const filterComplex = filters.join(',');

  const args = [
    '-y',
    '-i', inputPath,
    ...(filterComplex ? ['-vf', filterComplex] : []),
    '-c:v', 'libx264',
    '-preset', 'slow',
    '-pix_fmt', 'yuv420p',
    '-movflags', '+faststart',
    '-b:v', bitrateMap[bitrate] || '16M',
    '-c:a', 'aac',
    '-b:a', '320k',
    outputPath
  ];

  return await new Promise((resolve, reject) => {
    const ff = spawn(ffmpegPath, args, { windowsHide: true });

    ff.stderr.on('data', (data) => {
      const text = data.toString();
      const m = text.match(/time=(\d+):(\d+):(\d+\.\d+)/);
      if (m && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('process-log', text);
      }
    });

    ff.on('error', (err) => reject(err));

    ff.on('close', (code) => {
      if (code === 0) resolve({ ok: true, outputPath });
      else reject(new Error(`ffmpeg exited with code ${code}`));
    });
  });
});
