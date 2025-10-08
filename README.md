# VEO 3 Video Generator

A React.js application for generating videos using the VEO 3 API with support for single video generation, batch processing, and video history tracking.

## Features

- **API Key Management**: Secure storage of VEO 3 API key in browser's localStorage with clear option
- **Single Video Generation**: 
  - Text description input (required)
  - Model selection (veo-3, veo-3-turbo)
  - Aspect ratio selection (16:9, 9:16, 1:1, 4:3, 3:4)
  - Optional image upload for image-to-video generation
  - Optional negative prompt to exclude unwanted elements
- **Batch Processing**: 
  - Import text files with one prompt per line
  - Process multiple videos automatically
  - Preview loaded prompts before processing
- **Video History**: 
  - Track all generated videos with timestamps
  - Display generation parameters and status
  - Clear history option
  - Persistent storage in localStorage

## Getting Started

1. Clone this repository
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the development server:
   ```bash
   npm run dev
   ```
4. Open http://localhost:5173 in your browser

## Usage

### First Time Setup
1. Enter your VEO 3 API key when prompted
2. The API key will be securely stored in your browser's localStorage

### Generating Videos

#### Single Video
1. Enter a description of the video you want to generate
2. Select your preferred model and aspect ratio
3. Optionally upload an image for image-to-video generation
4. Optionally add a negative prompt
5. Click "Generate Video"

#### Batch Processing
1. Create a text file with one video prompt per line (see `sample-prompts.txt`)
2. Click "Import Text File" and select your file
3. Review the preview of loaded prompts
4. Click "Process Batch" to generate all videos

### Managing API Key
- Click "Clear API Key" to remove the stored key and enter a new one
- The application will prompt for the API key if none is stored

### Video History
- All generated videos are automatically saved to history
- View generation parameters, timestamps, and status
- Click "View Video" links for completed videos
- Use "Clear History" to remove all history records

## API Integration

This application is fully integrated with **Google's official VEO 3 API** through the Gemini API platform.

### Getting Your API Key

1. Visit [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Create a new API key
3. Ensure you have access to VEO 3 (may require waitlist approval)
4. Enter your API key in the application

### API Features

- **Official Google VEO 3 Integration**: Uses the official `veo-3.0-generate-001` model
- **Long-running Operations**: Properly handles async video generation with polling
- **Image-to-Video Support**: Upload images for image-to-video generation
- **Real-time Status Updates**: Shows processing status with automatic completion detection
- **Error Handling**: Comprehensive error handling with detailed error messages

### Demo Mode

For testing without an API key, use "demo" as your API key to see simulated responses.

## File Structure

```
src/
├── App.jsx          # Main application component
├── App.css          # Styling and responsive design
└── main.jsx         # Application entry point

sample-prompts.txt   # Example batch prompts file
```

## Technologies Used

- React 18
- Vite (build tool)
- CSS3 with responsive design
- localStorage for data persistence
- File API for batch processing

## Browser Support

- Modern browsers with localStorage support
- File API support for batch processing
- ES6+ JavaScript features

## Development

To add new features or modify the application:

1. The main component logic is in `src/App.jsx`
2. Styling is in `src/App.css` with mobile-responsive design
3. All data is stored locally in the browser (no backend required)

## Security Note

API keys are stored locally in the browser's localStorage. This is suitable for development and personal use. For production applications, consider implementing proper API key management with server-side storage.
