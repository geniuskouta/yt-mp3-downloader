import { useState, useEffect } from 'react'

// A simple regex to find the download percentage from yt-dlp's output
const progressRegex = /\[download\]\s+([0-9.]+)%/

function App() {
  const [url, setUrl] = useState('')
  const [downloadDir, setDownloadDir] = useState('')
  const [status, setStatus] = useState('idle') // 'idle', 'downloading', 'success', 'error'
  const [progress, setProgress] = useState(0)
  const [downloadedFilePathList, setDownloadedFilePathList] = useState<string[]>([]);

  // This effect sets up the IPC listeners when the component mounts.
  useEffect(() => {
    // Listener for progress updates
    const removeProgressListener = window.api.onDownloadProgress((progressText) => {
      const match = progressText.match(progressRegex)
      if (match && match[1]) {
        console.log(match[1])
        setProgress(Number(match[1]))
      }
    })

    // Listener for download completion
    const removeCompleteListener = window.api.onDownloadComplete((filePath: string) => {
      if(filePath) {
        // ✅ Use the functional update form here
        setDownloadedFilePathList(prevList => [filePath, ...prevList])
      }
      setStatus('success')
    })

    // Listener for errors
    const removeErrorListener = window.api.onDownloadError((error) => {
      console.log(error)
      setStatus('error')
    })

    // Cleanup function to remove listeners when the component unmounts
    return () => {
      removeProgressListener()
      removeCompleteListener()
      removeErrorListener()
    }
  }, [])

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
    setProgress(0)
    window.api.downloadMp3(url, downloadDir)
  }

  const handleShowInFolder = (downloadedFilePath) => {
    window.api.showItemInFolder(downloadedFilePath)
  }

  return (
    <div className="">
        <div className='app-title'>Download Youtube</div>
        <input
          id="url-input"
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste a youtube URL to download"
          className="yt-url-input"
        />
        <div className='yt-download-action-button-group'>
          <button
            onClick={handleDownload}
            disabled={!url || !downloadDir || status === 'downloading'}
            className="yt-download-button"
          >
            {status === 'downloading' ? 'Downloading...' : 'Download MP3'}
          </button>
        </div>
        <div className='yt-download-dir-container'>
          <input
            id="download-dir-input"
            type="text"
            value={downloadDir}
            placeholder="Browse to select the folder"
            readOnly
            className="yt-download-dir-input"
          />
          <button
            onClick={handleSelectDirectory}
            className="yt-download-dir-button"
          >
            Browse
          </button>
        </div>
        {
          status == 'downloading' &&
          <div className='download-progress-wrapper'>
            <div className='download-progress' style={{ width: progress + '%'}}></div>
          </div>
        }
        <div className='yt-download-file-show-button-group'>
          {downloadedFilePathList.map(downloadFilePath => {
            return <button className="yt-download-file-show-button" onClick={() => handleShowInFolder(downloadFilePath)}>{downloadFilePath}</button>
          })}
        </div>
      </div>
  )
}

export default App
