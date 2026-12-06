import { contextBridge, ipcRenderer } from 'electron'

// The renderer gets a few narrow functions, never ipcRenderer itself.
contextBridge.exposeInMainWorld('ally', {
  version: '0.2.0',
  platform: process.platform,
  getToken: (): Promise<string> => ipcRenderer.invoke('ally:token'),
  minimize: () => ipcRenderer.send('window:minimize'),
  close: () => ipcRenderer.send('window:close'),
})
