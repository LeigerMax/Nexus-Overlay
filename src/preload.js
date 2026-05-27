const { contextBridge, ipcRenderer } = require('electron');

// Expose safe APIs to the renderer processes
contextBridge.exposeInMainWorld('api', {
  // Config management
  getConfig: () => ipcRenderer.invoke('get-config'),
  saveConfig: (config) => ipcRenderer.invoke('save-config', config),
  
  // Connection status events
  onConnectionStatus: (callback) => {
    const subscription = (event, status) => callback(status);
    ipcRenderer.on('connection-status', subscription);
    return () => {
      ipcRenderer.removeListener('connection-status', subscription);
    };
  },
  
  // Overlay events
  onShowMeme: (callback) => {
    const subscription = (event, data) => callback(data);
    ipcRenderer.on('show-meme', subscription);
    return () => {
      ipcRenderer.removeListener('show-meme', subscription);
    };
  },
  
  onConfigUpdated: (callback) => {
    const subscription = (event, config) => callback(config);
    ipcRenderer.on('config-updated', subscription);
    return () => {
      ipcRenderer.removeListener('config-updated', subscription);
    };
  },
  
  // Local testing trigger
  triggerTestMeme: () => ipcRenderer.send('trigger-test-meme'),
  
  // Clean close trigger
  closeApp: () => ipcRenderer.send('close-app')
});
