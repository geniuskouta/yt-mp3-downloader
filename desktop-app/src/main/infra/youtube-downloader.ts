import { spawn } from 'child_process'
import path from 'path'
import EventEmitter from 'events'
import { app } from 'electron'
/**
 * Manages the download and conversion of a YouTube video to MP3
 * by wrapping the yt-dlp command-line tool.
 *
 * It emits the following events:
 * - 'progress': (data: string) - Raw stdout data from yt-dlp.
 * - 'error': (error: string) - An error message.
 * - 'finish': (message: string) - A success message upon completion.
 */
class YoutubeDownloader extends EventEmitter {
  constructor() {
    super()
  }

  /**
   * Starts the download and conversion process.
   * @param {string} url The YouTube video URL.
   * @param {string} downloadDir The absolute path to the directory where the MP3 should be saved.
   */
  downloadAsMp3(url, downloadDir) {
    // 1. Validate inputs
    if (!url || !downloadDir) {
      // Emit an error event and stop execution.
      this.emit('error', 'Validation Error: URL and download directory are required.')
      return
    }

    const outputTemplate = path.join(downloadDir, '%(title)s.mp3')

    let ytDlpPath = "";
    let ffmpegPath = "";
    if (!app.isPackaged) {
      // DEVELOPMENT PATHS
      // Use yt-dlp from your project's resources folder
      ytDlpPath = path.join(process.cwd(), 'resources/bin/yt-dlp');
      // Use ffmpeg directly from the node_modules package
      ffmpegPath = require('ffmpeg-static');
    } else {
      // PACKAGED APP (PRODUCTION) PATHS
      // Both binaries have been copied to the 'bin' folder inside the app's resources.
      const binaryDirectory = path.join(process.resourcesPath, 'bin');
      const executableSuffix = process.platform === 'win32' ? '.exe' : '';
      
      ytDlpPath = path.join(binaryDirectory, `yt-dlp${executableSuffix}`);
      ffmpegPath = path.join(binaryDirectory, `ffmpeg${executableSuffix}`);
    }

    const args = [
      '--ffmpeg-location', ffmpegPath, // <-- THIS IS THE KEY
      '--extract-audio',
      '--audio-format', 'mp3',
      '--audio-quality', '0',
      '-o', outputTemplate,
      '--no-playlist',
      url
    ]

    const ytDlpProcess = spawn(ytDlpPath, args)

    console.log(`Spawning yt-dlp with args: ${args.join(' ')}`)

    // 2. Listen to the process's stdout for progress updates
    let finalFilePath = null;
    ytDlpProcess.stdout.on('data', (data) => {
      const output = data.toString()
      this.emit('progress', output)

      const destinationPrefix = '[ExtractAudio] Destination: ';

      if (output.includes(destinationPrefix)) {
        // 3. If it does, extract the path that comes after the prefix
        //    and save it to our variable.
        finalFilePath = output.substring(destinationPrefix.length).trim();
      }

    })

    // 3. Listen to stderr for potential errors
    ytDlpProcess.stderr.on('data', (data) => {
      const errorOutput = data.toString()
      // Note: yt-dlp sometimes prints warnings to stderr, but we'll treat them as errors for simplicity.
      this.emit('error', errorOutput)
    })

    // 4. Handle process exit
    ytDlpProcess.on('close', (code) => {
      if (code === 0) {
        console.log('yt-dlp process finished successfully.')
        this.emit('finish', finalFilePath)
      } else {
        console.error(`yt-dlp process exited with code ${code}`)
        // The 'error' event for a non-zero exit might have already been sent via stderr,
        // but we send a fallback message just in case.
        this.emit('error', `Download failed. Process exited with code ${code}.`)
      }
    })

    // 5. Handle errors in spawning the process itself
    ytDlpProcess.on('error', (err) => {
      console.error('Failed to start yt-dlp process.', err)
      this.emit('error', `Failed to start subprocess: ${err.message}. Is yt-dlp installed and in your PATH?`)
    })
  }
}

export default YoutubeDownloader
