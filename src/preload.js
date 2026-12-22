const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('StremioOLED', {
  fetchImageDataUrl: (url) => ipcRenderer.invoke('oled:fetch-img', url)
});
