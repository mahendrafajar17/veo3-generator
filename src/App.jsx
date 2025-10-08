import React, { useState, useEffect } from 'react';
import './App.css';

const API_KEY_STORAGE = 'veo3_api_key';
const VIDEO_HISTORY_STORAGE = 'veo3_video_history';

const MODEL_OPTIONS = [
  'veo-3',
  'veo-3-turbo'
];

const RATIO_OPTIONS = [
  '16:9',
  '9:16',
  '1:1',
  '4:3',
  '3:4'
];

function App() {
  const [apiKey, setApiKey] = useState('');
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  
  // Single video generation state
  const [description, setDescription] = useState('');
  const [selectedModel, setSelectedModel] = useState(MODEL_OPTIONS[0]);
  const [selectedRatio, setSelectedRatio] = useState(RATIO_OPTIONS[0]);
  const [image, setImage] = useState(null);
  const [negativePrompt, setNegativePrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [sessionId] = useState(() => Date.now() + '-' + Math.random().toString(36).substr(2, 9));
  
  // Batch processing state
  const [batchFile, setBatchFile] = useState(null);
  const [batchPrompts, setBatchPrompts] = useState([]);
  const [isBatchProcessing, setIsBatchProcessing] = useState(false);
  
  // Video history
  const [videoHistory, setVideoHistory] = useState([]);
  const [isTestingApiKey, setIsTestingApiKey] = useState(false);

  useEffect(() => {
    // Load API key from localStorage
    const savedApiKey = localStorage.getItem(API_KEY_STORAGE);
    if (savedApiKey) {
      setApiKey(savedApiKey);
    } else {
      setShowApiKeyInput(true);
    }

    // Load video history
    const savedHistory = localStorage.getItem(VIDEO_HISTORY_STORAGE);
    if (savedHistory) {
      setVideoHistory(JSON.parse(savedHistory));
    }

    // Request notification permission
    if (window.Notification && Notification.permission === 'default') {
      Notification.requestPermission();
    }
  }, []);

  const saveApiKey = () => {
    if (apiKey.trim()) {
      localStorage.setItem(API_KEY_STORAGE, apiKey);
      setShowApiKeyInput(false);
    }
  };

  const clearApiKey = () => {
    localStorage.removeItem(API_KEY_STORAGE);
    setApiKey('');
    setShowApiKeyInput(true);
  };

  const saveVideoToHistory = (videoData) => {
    const newHistory = [videoData, ...videoHistory];
    setVideoHistory(newHistory);
    localStorage.setItem(VIDEO_HISTORY_STORAGE, JSON.stringify(newHistory));
  };

  const clearVideoHistory = () => {
    setVideoHistory([]);
    localStorage.removeItem(VIDEO_HISTORY_STORAGE);
  };

  const testApiKey = async () => {
    if (!apiKey.trim() || apiKey === 'demo' || apiKey.startsWith('demo-') || apiKey === 'test') {
      alert('Please enter a real API key to test (not demo)');
      return;
    }

    setIsTestingApiKey(true);
    try {
      // Test with a simple request to see if the API key works
      const testResponse = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models',
        {
          method: 'GET',
          headers: {
            'x-goog-api-key': apiKey,
          },
        }
      );

      if (testResponse.ok) {
        const models = await testResponse.json();
        const hasVeo3 = models.models?.some(model => model.name?.includes('veo-3'));
        
        if (hasVeo3) {
          alert('✅ API Key is valid and has VEO 3 access!');
        } else {
          alert('⚠️ API Key is valid but VEO 3 model may not be available. You might need to upgrade to a paid tier or enable VEO 3 access.');
        }
      } else {
        const errorText = await testResponse.text();
        alert(`❌ API Key test failed: ${testResponse.status} ${testResponse.statusText}\n\nDetails: ${errorText}`);
      }
    } catch (error) {
      alert(`❌ Error testing API key: ${error.message}`);
    } finally {
      setIsTestingApiKey(false);
    }
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImage(file);
    }
  };

  const handleBatchFileUpload = (e) => {
    const file = e.target.files[0];
    if (file && file.type === 'text/plain') {
      setBatchFile(file);
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target.result;
        const prompts = text.split('\n').filter(line => line.trim() !== '');
        setBatchPrompts(prompts);
      };
      reader.readAsText(file);
    }
  };

  const generateVideo = async (prompt, useNegativePrompt = true) => {
    try {
      // Check if this is a demo/placeholder API key
      if (apiKey === 'demo' || apiKey.startsWith('demo-') || apiKey === 'test') {
        // Demo mode - simulate API processing time
        await new Promise(resolve => setTimeout(resolve, 2000));
        
        const result = {
          video_url: `https://example.com/demo-video-${Date.now()}.mp4`,
          thumbnail_url: `https://example.com/demo-thumb-${Date.now()}.jpg`,
          status: 'completed'
        };
        
        const videoData = {
          id: Date.now(),
          prompt,
          model: selectedModel,
          ratio: selectedRatio,
          negativePrompt: useNegativePrompt ? negativePrompt : '',
          timestamp: new Date().toISOString(),
          status: 'completed',
          videoUrl: result.video_url,
          thumbnailUrl: result.thumbnail_url,
          sessionId: sessionId,
          isDemo: true
        };

        saveVideoToHistory(videoData);
        return videoData;
      }

      // REAL GOOGLE VEO 3 API INTEGRATION
      console.log('Using API key:', apiKey.substring(0, 10) + '...' + apiKey.substring(apiKey.length - 4));
      
      // Step 1: Create the initial video generation request
      const requestBody = {
        instances: [{
          prompt: prompt
        }],
        parameters: {
          aspectRatio: selectedRatio,
        }
      };

      // Add negative prompt if provided
      if (useNegativePrompt && negativePrompt.trim()) {
        requestBody.parameters.negativePrompt = negativePrompt;
      }

      // Add image if provided (for image-to-video)
      if (image) {
        // Convert image to base64 for API
        const base64Image = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => {
            const base64 = reader.result.split(',')[1]; // Remove data:image/...;base64, prefix
            resolve(base64);
          };
          reader.readAsDataURL(image);
        });
        
        requestBody.instances[0].image = {
          data: base64Image
        };
      }

      // Step 1: Start the video generation (long-running operation)
      const generateResponse = await fetch(
        'https://generativelanguage.googleapis.com/v1beta/models/veo-3.0-generate-001:predictLongRunning',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify(requestBody),
        }
      );

      if (!generateResponse.ok) {
        const errorText = await generateResponse.text();
        console.error('Full API Error Response:', {
          status: generateResponse.status,
          statusText: generateResponse.statusText,
          headers: Object.fromEntries(generateResponse.headers.entries()),
          body: errorText
        });
        
        // Provide more helpful error messages
        if (generateResponse.status === 400) {
          const errorData = JSON.parse(errorText);
          if (errorData.error?.message?.includes('API key not valid')) {
            throw new Error(`Invalid API Key. Please check that:\n1. Your API key is correct\n2. You have VEO 3 access enabled\n3. The API key has permission for video generation\n\nGet your API key from: https://aistudio.google.com/apikey`);
          }
        } else if (generateResponse.status === 403) {
          const errorData = JSON.parse(errorText);
          if (errorData.error?.message?.includes('Generative Language API has not been used')) {
            throw new Error(`Generative Language API is not enabled!\n\nPlease:\n1. Visit: ${errorData.error.details?.[0]?.metadata?.activationUrl || 'https://console.developers.google.com/apis/api/generativelanguage.googleapis.com/overview'}\n2. Enable the Generative Language API\n3. Wait a few minutes for changes to propagate\n4. Try again`);
          }
        }
        
        throw new Error(`API Error: ${generateResponse.status} ${generateResponse.statusText} - ${errorText}`);
      }

      const operationData = await generateResponse.json();
      console.log('Initial operation data:', JSON.stringify(operationData, null, 2));
      
      const operationName = operationData.name;

      if (!operationName) {
        console.error('No operation name in response:', operationData);
        throw new Error('No operation name returned from API');
      }
      
      console.log('Operation name:', operationName);

      // Save initial status to history
      const initialVideoData = {
        id: Date.now(),
        prompt,
        model: selectedModel,
        ratio: selectedRatio,
        negativePrompt: useNegativePrompt ? negativePrompt : '',
        timestamp: new Date().toISOString(),
        status: 'processing',
        operationName: operationName,
        sessionId: sessionId,
        isDemo: false
      };

      saveVideoToHistory(initialVideoData);

      // Step 2: Poll the operation status until completion
      const pollOperation = async () => {
        const pollResponse = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/${operationName}`,
          {
            method: 'GET',
            headers: {
              'x-goog-api-key': apiKey,
            },
          }
        );

        if (!pollResponse.ok) {
          throw new Error(`Poll Error: ${pollResponse.status} ${pollResponse.statusText}`);
        }

        const pollData = await pollResponse.json();
        console.log('Poll response data:', JSON.stringify(pollData, null, 2));
        
        if (pollData.done) {
          if (pollData.error) {
            throw new Error(`Generation failed: ${pollData.error.message}`);
          }
          
          // Extract video URL from response using the correct VEO 3 response structure
          let videoUri = null;
          
          // Correct VEO 3 response structure
          if (pollData.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri) {
            videoUri = pollData.response.generateVideoResponse.generatedSamples[0].video.uri;
          }
          // Fallback: try other possible structures just in case
          else if (pollData.response?.predictions?.[0]?.videoUri) {
            videoUri = pollData.response.predictions[0].videoUri;
          } else if (pollData.response?.predictions?.[0]?.video_uri) {
            videoUri = pollData.response.predictions[0].video_uri;
          } else if (pollData.response?.predictions?.[0]?.content?.video_url) {
            videoUri = pollData.response.predictions[0].content.video_url;
          } else if (pollData.response?.predictions?.[0]?.content?.uri) {
            videoUri = pollData.response.predictions[0].content.uri;
          }
          
          console.log('Extracted video URI:', videoUri);
          
          if (!videoUri) {
            console.error('Could not find video URI in response. Full response:', pollData);
            throw new Error(`No video URI found in response. Check console for full response data.`);
          }

          // Update video data with completion
          const completedVideoData = {
            ...initialVideoData,
            status: 'completed',
            videoUrl: videoUri,
            completedAt: new Date().toISOString()
          };

          // Update history with completed video
          const currentHistory = JSON.parse(localStorage.getItem(VIDEO_HISTORY_STORAGE) || '[]');
          const updatedHistory = currentHistory.map(video => 
            video.id === initialVideoData.id ? completedVideoData : video
          );
          setVideoHistory(updatedHistory);
          localStorage.setItem(VIDEO_HISTORY_STORAGE, JSON.stringify(updatedHistory));

          // Show success notification
          if (window.Notification && Notification.permission === 'granted') {
            new Notification('✅ Video Generated!', {
              body: `Your video "${prompt.substring(0, 50)}..." is ready!`,
              icon: '/vite.svg'
            });
          }

          return completedVideoData;
        } else {
          // Still processing, wait and poll again
          await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5 seconds
          return pollOperation();
        }
      };

      return await pollOperation();
    } catch (error) {
      console.error('Error generating video:', error);
      const errorData = {
        id: Date.now(),
        prompt,
        model: selectedModel,
        ratio: selectedRatio,
        timestamp: new Date().toISOString(),
        status: 'error',
        error: error.message,
        sessionId: sessionId,
      };
      saveVideoToHistory(errorData);
      throw error;
    }
  };

  const handleSingleGenerate = async () => {
    if (!description.trim()) {
      alert('Please enter a video description');
      return;
    }

    setIsProcessing(true);
    try {
      await generateVideo(description);
      setDescription('');
      setImage(null);
      setNegativePrompt('');
      document.getElementById('image-upload').value = '';
    } catch (error) {
      alert(`Error: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleBatchGenerate = async () => {
    if (batchPrompts.length === 0) {
      alert('Please upload a valid text file with prompts');
      return;
    }

    setIsBatchProcessing(true);
    try {
      for (let i = 0; i < batchPrompts.length; i++) {
        const prompt = batchPrompts[i];
        if (prompt.trim()) {
          await generateVideo(prompt, false); // Don't use negative prompt for batch
          // Add a small delay between requests to avoid rate limiting
          await new Promise(resolve => setTimeout(resolve, 1000));
        }
      }
      setBatchFile(null);
      setBatchPrompts([]);
      document.getElementById('batch-upload').value = '';
    } catch (error) {
      alert(`Batch processing error: ${error.message}`);
    } finally {
      setIsBatchProcessing(false);
    }
  };

  if (showApiKeyInput || !apiKey) {
    return (
      <div className="app">
        <div className="api-key-setup">
          <h1>VEO 3 Video Generator</h1>
          <div className="card">
            <h2>Setup API Key</h2>
            <div className="form-group">
              <label htmlFor="api-key">VEO 3 API Key:</label>
              <input
                id="api-key"
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Enter your VEO 3 API key or 'demo' for testing"
              />
              <p className="api-hint">
                💡 <strong>For testing:</strong> Use "demo" as the API key to try the interface with simulated responses.
                <br /><br />
                🔑 <strong>For real VEO 3:</strong> 
                <br />1. Get your Google AI API key from <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer">Google AI Studio</a>
                <br />2. Enable the Generative Language API in <a href="https://console.developers.google.com/apis/api/generativelanguage.googleapis.com/overview" target="_blank" rel="noopener noreferrer">Google Cloud Console</a>
                <br />3. Make sure you have billing enabled (VEO 3 requires paid tier)
                <br /><br />
                ⚠️ <strong>Common Issues:</strong>
                <br />• "API not enabled" → Enable Generative Language API in Google Cloud Console
                <br />• "Permission denied" → Check billing is enabled and API key is correct
                <br />• Video not playing → Use download/open in new tab buttons
              </p>
            </div>
            <button onClick={saveApiKey} disabled={!apiKey.trim()}>
              Save API Key
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <header className="app-header">
        <div className="header-left">
          <h1>VEO 3 Video Generator</h1>
          <div className="header-badges">
            {(apiKey === 'demo' || apiKey.startsWith('demo-') || apiKey === 'test') && (
              <span className="demo-badge">🎭 Demo Mode</span>
            )}
            <span className="session-badge" title={`Session ID: ${sessionId}`}>
              📝 Active Session
            </span>
          </div>
        </div>
        <div className="header-buttons">
          <button 
            className="test-api-btn" 
            onClick={testApiKey}
            disabled={isTestingApiKey || !apiKey || apiKey === 'demo' || apiKey.startsWith('demo-') || apiKey === 'test'}
          >
            {isTestingApiKey ? 'Testing...' : 'Test API Key'}
          </button>
          <button className="clear-api-btn" onClick={clearApiKey}>
            Clear API Key
          </button>
        </div>
      </header>

      <main className="main-content">
        {/* Single Video Generation */}
        <section className="card">
          <h2>Generate Single Video</h2>
          
          <div className="form-group">
            <label htmlFor="description">Video Description *</label>
            <textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the video you want to generate..."
              rows={3}
            />
            {videoHistory.length > 0 && (
              <details className="prompt-history">
                <summary>🔄 Reuse Previous Prompts</summary>
                <div className="prompt-suggestions">
                  {[...new Set(videoHistory.map(v => v.prompt))].slice(0, 5).map((prompt, index) => (
                    <button
                      key={index}
                      type="button"
                      className="prompt-suggestion"
                      onClick={() => setDescription(prompt)}
                    >
                      {prompt.length > 60 ? prompt.substring(0, 60) + '...' : prompt}
                    </button>
                  ))}
                </div>
              </details>
            )}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label htmlFor="model">Model</label>
              <select
                id="model"
                value={selectedModel}
                onChange={(e) => setSelectedModel(e.target.value)}
              >
                {MODEL_OPTIONS.map(model => (
                  <option key={model} value={model}>{model}</option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="ratio">Aspect Ratio</label>
              <select
                id="ratio"
                value={selectedRatio}
                onChange={(e) => setSelectedRatio(e.target.value)}
              >
                {RATIO_OPTIONS.map(ratio => (
                  <option key={ratio} value={ratio}>{ratio}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="image-upload">Upload Image (Optional)</label>
            <input
              id="image-upload"
              type="file"
              accept="image/*"
              onChange={handleImageUpload}
            />
            {image && <p className="file-info">Selected: {image.name}</p>}
          </div>

          <div className="form-group">
            <label htmlFor="negative-prompt">Negative Prompt (Optional)</label>
            <textarea
              id="negative-prompt"
              value={negativePrompt}
              onChange={(e) => setNegativePrompt(e.target.value)}
              placeholder="Describe what you don't want in the video..."
              rows={2}
            />
          </div>

          <button
            className="process-btn"
            onClick={handleSingleGenerate}
            disabled={isProcessing || !description.trim()}
          >
            {isProcessing ? 'Processing...' : 'Generate Video'}
          </button>
        </section>

        {/* Batch Processing */}
        <section className="card">
          <h2>Batch Processing</h2>
          
          <div className="form-group">
            <label htmlFor="batch-upload">Import Text File (One prompt per line)</label>
            <input
              id="batch-upload"
              type="file"
              accept=".txt"
              onChange={handleBatchFileUpload}
            />
            {batchFile && (
              <p className="file-info">
                Selected: {batchFile.name} ({batchPrompts.length} prompts)
              </p>
            )}
          </div>

          {batchPrompts.length > 0 && (
            <div className="batch-preview">
              <h3>Preview ({batchPrompts.length} prompts):</h3>
              <div className="prompt-list">
                {batchPrompts.slice(0, 5).map((prompt, index) => (
                  <div key={index} className="prompt-item">
                    {index + 1}. {prompt.length > 100 ? prompt.substring(0, 100) + '...' : prompt}
                  </div>
                ))}
                {batchPrompts.length > 5 && (
                  <div className="prompt-item">... and {batchPrompts.length - 5} more</div>
                )}
              </div>
            </div>
          )}

          <button
            className="process-btn"
            onClick={handleBatchGenerate}
            disabled={isBatchProcessing || batchPrompts.length === 0}
          >
            {isBatchProcessing ? 'Processing Batch...' : 'Process Batch'}
          </button>
        </section>

        {/* Video History */}
        <section className="card">
          <div className="section-header">
            <h2>Video History ({videoHistory.length})</h2>
            {videoHistory.length > 0 && (
              <button className="clear-history-btn" onClick={clearVideoHistory}>
                Clear History
              </button>
            )}
          </div>

          {videoHistory.length === 0 ? (
            <p className="no-history">No videos generated yet.</p>
          ) : (
            <div className="history-list">
              {videoHistory.map((video, index) => {
                const isNewlyCompleted = video.status === 'completed' && video.completedAt && 
                  new Date() - new Date(video.completedAt) < 30000; // Highlight for 30 seconds
                return (
                <div key={video.id} className={`history-item ${video.status} ${isNewlyCompleted ? 'newly-completed' : ''}`}>
                  <div className="history-header">
                    <div className="timestamp-section">
                      <span className="timestamp">
                        {new Date(video.timestamp).toLocaleString()}
                      </span>
                      {isNewlyCompleted && (
                        <span className="new-badge">🆕 NEW</span>
                      )}
                    </div>
                    <span className={`status ${video.status}`}>
                      {video.status}
                    </span>
                  </div>
                  
                  <div className="video-details">
                    <p className="prompt"><strong>Prompt:</strong> {video.prompt}</p>
                    <div className="meta-info">
                      <span>Model: {video.model}</span>
                      <span>Ratio: {video.ratio}</span>
                      {video.negativePrompt && (
                        <span>Negative: {video.negativePrompt}</span>
                      )}
                      {video.isDemo && (
                        <span className="demo-indicator">🎭 Demo</span>
                      )}
                    </div>
                  </div>

                  {video.status === 'completed' && video.videoUrl && (
                    <div className="video-result">
                      <div className="video-player">
                        <video 
                          controls 
                          preload="metadata"
                          className="generated-video"
                          poster={video.thumbnailUrl}
                          onLoadStart={() => console.log('Video loading started')}
                          onCanPlay={() => console.log('Video can play')}
                          onError={(e) => {
                            console.error('Video error:', e);
                            // Hide video player on error and show fallback
                            e.target.parentElement.style.display = 'none';
                            const fallback = e.target.parentElement.nextElementSibling;
                            if (fallback && fallback.classList.contains('video-fallback')) {
                              fallback.style.display = 'block';
                            }
                          }}
                          crossOrigin="anonymous"
                        >
                          <source src={`${video.videoUrl}${video.videoUrl.includes('?') ? '&' : '?'}key=${apiKey}`} type="video/mp4" />
                          Maaf, browser Anda tidak mendukung pemutar video.
                        </video>
                      </div>
                      <div className="video-fallback" style={{display: 'none'}}>
                        <div className="fallback-message">
                          <p>⚠️ Video tidak dapat ditampilkan langsung di browser.</p>
                          <p>Gunakan tombol di bawah untuk mengakses video:</p>
                        </div>
                      </div>
                      <div className="video-actions">
                        <a 
                          href={`${video.videoUrl}${video.videoUrl.includes('?') ? '&' : '?'}key=${apiKey}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="video-link"
                          download={`veo3-video-${video.id}.mp4`}
                        >
                          📥 Download Video
                        </a>
                        <a 
                          href={`${video.videoUrl}${video.videoUrl.includes('?') ? '&' : '?'}key=${apiKey}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="video-link secondary"
                        >
                          🔗 Open in New Tab
                        </a>
                      </div>
                    </div>
                  )}

                  {video.status === 'error' && (
                    <div className="error-message">
                      Error: {video.error}
                    </div>
                  )}
                </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}

export default App;
