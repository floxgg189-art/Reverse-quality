const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('rq', {
  pickVideo: () => ipcRenderer.invoke('pick-video'),
  pickOutput: (defaultName) => ipcRenderer.invoke('pick-output', defaultName),
  processVideo: (payload) => ipcRenderer.invoke('process-video', payload),
  onProcessLog: (callback) => {
    ipcRenderer.on('process-log', (_event, data) => callback(data));
  }
});
