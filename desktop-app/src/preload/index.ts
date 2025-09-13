import { contextBridge, ipcRenderer } from 'electron'
import { electronAPI } from '@electron-toolkit/preload'

type CustomAPI = {
  selectDirectory: () => void
  downloadMp3: (url: string, directory: string) => void
  onDownloadProgress: (callback: (progress: number) => void) => void
  onDownloadComplete: (callback: (message: string) => void) => void
  onDownloadError: (callback: (message: string) => void) => void,
  showItemInFolder: (filePath: string) => void
}

// Custom APIs for renderer
const api: CustomAPI = {
  selectDirectory: () => ipcRenderer.invoke('dialog:openDirectory'),
  downloadMp3: (url: string, directory: string) => ipcRenderer.send('yt.download.mp3', { url, downloadDir: directory }),
  onDownloadProgress: (callback) => {
    const listener = (event, progress) => callback(progress)
    ipcRenderer.on('yt.download.mp3.progress', listener)
    return () => ipcRenderer.removeListener('yt.download.mp3.progress', listener)
  },
  onDownloadComplete: (callback) => {
    const listener = (event, message) => callback(message)
    ipcRenderer.on('yt.download.mp3.complete', listener)
    return () => ipcRenderer.removeListener('yt.download.mp3.complete', listener)
  },
  onDownloadError: (callback) => {
    const listener = (event, error) => callback(error)
    ipcRenderer.on('yt.download.mp3.error', listener)
    return () => ipcRenderer.removeListener('yt.download.mp3.error', listener)
  },
  showItemInFolder: (filePath: string) => {
    ipcRenderer.send('shell:showItemInFolder', filePath)
  }
}

// Use `contextBridge` APIs to expose Electron APIs to
// renderer only if context isolation is enabled, otherwise
// just add to the DOM global.
if (process.contextIsolated) {
  try {
    contextBridge.exposeInMainWorld('electron', electronAPI)
    contextBridge.exposeInMainWorld('api', api)
  } catch (error) {
    console.error(error)
  }
} else {
  // @ts-ignore (define in dts)
  window.electron = electronAPI
  // @ts-ignore (define in dts)
  window.api = api
}
