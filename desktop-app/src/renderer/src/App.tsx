import { useState, useEffect } from 'react'

// A simple regex to find the download percentage from yt-dlp's output
const progressRegex = /\[download\]\s+([0-9.]+)%/

function App() {
  const [url, setUrl] = useState('')
  const [downloadDir, setDownloadDir] = useState('')
  const [status, setStatus] = useState('idle') // 'idle', 'downloading', 'success', 'error'
  const [progress, setProgress] = useState('')

  // This effect sets up the IPC listeners when the component mounts.
  useEffect(() => {
    // Listener for progress updates
    const removeProgressListener = window.api.onDownloadProgress((progressText) => {
      const match = progressText.match(progressRegex)
      if (match && match[1]) {
        setProgress(`${match[1]}%`)
      }
      // You could also display the raw text if you prefer:
      // setProgress(progressText);
    })

    // Listener for download completion
    const removeCompleteListener = window.api.onDownloadComplete((message) => {
      setStatus('success')
      setProgress(message)
    })

    // Listener for errors
    const removeErrorListener = window.api.onDownloadError((error) => {
      setStatus('error')
      setProgress(`Error: ${error}`)
    })

    // Cleanup function to remove listeners when the component unmounts
    return () => {
      removeProgressListener()
      removeCompleteListener()
      removeErrorListener()
    }
  }, []) // Empty dependency array means this effect runs only once

  const handleSelectDirectory = async () => {
    const dir = await window.api.selectDirectory()
    if (dir) {
      setDownloadDir(dir)
    }
  }

  const handleDownload = () => {
    if (!url || !downloadDir) {
      alert('Please provide a valid YouTube URL and select a download directory.')
      return
    }
    setStatus('downloading')
    setProgress('Starting download...')
    window.api.downloadMp3(url, downloadDir)
  }

  const getStatusColor = () => {
    switch (status) {
      case 'downloading':
        return 'text-blue-400'
      case 'success':
        return 'text-green-400'
      case 'error':
        return 'text-red-400'
      default:
        return 'text-gray-400'
    }
  }

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-800 text-white font-sans">
      <div className="w-full max-w-lg p-8 space-y-6 bg-gray-900 rounded-xl shadow-2xl">
        <h1 className="text-3xl font-bold text-center text-blue-400">YT MP3 Downloader</h1>

        {/* URL Input */}
        <div className="space-y-2">
          <label htmlFor="url-input" className="text-sm font-medium text-gray-300">
            YouTube URL
          </label>
          <input
            id="url-input"
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            className="w-full px-4 py-2 text-white bg-gray-700 border border-gray-600 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {/* Directory Selector */}
        <div className="space-y-2">
          <button
            onClick={handleSelectDirectory}
            className="w-full px-4 py-2 font-semibold text-white bg-gray-600 rounded-md hover:bg-gray-700 transition duration-200 focus:outline-none focus:ring-2 focus:ring-gray-500"
          >
            Select Download Folder
          </button>
          {downloadDir && (
            <p className="text-xs text-center text-gray-400 break-all">Saving to: {downloadDir}</p>
          )}
        </div>

        {/* Download Button */}
        <button
          onClick={handleDownload}
          disabled={!url || !downloadDir || status === 'downloading'}
          className="w-full px-4 py-3 font-bold text-white bg-blue-600 rounded-md hover:bg-blue-700 transition duration-200 disabled:bg-gray-500 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {status === 'downloading' ? 'Downloading...' : 'Download MP3'}
        </button>

        {/* Status Display */}
        {status !== 'idle' && (
          <div className="p-4 mt-4 text-center bg-gray-800 rounded-md">
            <p className={`text-sm font-medium ${getStatusColor()}`}>{progress}</p>
          </div>
        )}
      </div>
    </div>
  )
}

export default App