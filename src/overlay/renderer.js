// Elements references
const memeCard = document.getElementById('meme-card');
const memeAuthor = document.getElementById('meme-author');
const memeImage = document.getElementById('meme-image');
const memeVideo = document.getElementById('meme-video');
const memeCaption = document.getElementById('meme-caption');

// Animation active timers
let exitTimeout = null;
let hideTimeout = null;

// Reusable single AudioContext instance to prevent context exhaustion and memory leaks
let audioCtx = null;

// Synthesize a high-quality modern 'pop/blip' sound via Web Audio API
function playNotificationSound() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;

    if (!audioCtx) {
      audioCtx = new AudioContext();
    } else if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.type = 'sine';
    const now = audioCtx.currentTime;

    // Smooth pleasant ascending pitch (glissando blip)
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(740, now + 0.12);

    // Quick pop envelope
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.2, now + 0.03); // Quick attack
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22); // Sweet decay

    osc.start(now);
    osc.stop(now + 0.25);
  } catch (err) {
    console.error('Error generating notification sound:', err);
  }
}

// URL validation to prevent non-http/https resources and security bypasses
function isValidHttpUrl(string) {
  try {
    const url = new URL(string);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

// Speak the meme text aloud via the Web Speech API (Text-to-Speech)
function speakMessage(text) {
  if (!text || text.trim() === '') return;

  try {
    if (window.speechSynthesis) {
      // Cancel any ongoing speech to prevent overlapping sounds
      window.speechSynthesis.cancel();
      
      const utterance = new SpeechSynthesisUtterance(text);
      
      // Select the first available French voice if it exists
      const voices = window.speechSynthesis.getVoices();
      const frVoice = voices.find(voice => voice.lang.startsWith('fr'));
      if (frVoice) {
        utterance.voice = frVoice;
      }
      
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.volume = 1.0; // Clear high-quality volume
      
      window.speechSynthesis.speak(utterance);
    }
  } catch (err) {
    console.error('Error with Text-to-Speech synthesis:', err);
  }
}

// Function to stop and clean up video elements to save resources
function cleanupVideo() {
  if (memeVideo) {
    try {
      memeVideo.pause();
      memeVideo.muted = true; // Mute it on cleanup to prevent any phantom audio leaks!
      memeVideo.removeAttribute('src'); // empty out source
      memeVideo.load();
    } catch (e) {
      console.error('Error during video cleanup:', e);
    }
  }
}

// Dynamically apply premium customization classes to the meme card
function applyConfigOptions(config) {
  if (!config) return;

  // Apply layout settings via CSS custom variables
  document.documentElement.style.setProperty('--meme-max-width', `${config.size}px`);

  // Apply transparent background class
  if (config.transparentBg) {
    memeCard.classList.add('transparent-bg');
  } else {
    memeCard.classList.remove('transparent-bg');
  }

  // Apply text scale class
  if (config.largeText) {
    memeCard.classList.add('large-text');
  } else {
    memeCard.classList.remove('large-text');
  }
}

// Listen for real-time config updates from the control panel
window.api.onConfigUpdated((config) => {
  applyConfigOptions(config);
});

// Receive and display a meme
window.api.onShowMeme(async (data) => {
  // Validate target URL protocols (strictly http/https)
  if (!data || !data.url || !isValidHttpUrl(data.url)) {
    console.warn('Ignored invalid or unsafe meme URL protocol:', data ? data.url : 'no data');
    return;
  }

  // Clear any existing animation timers if a new meme arrives
  if (exitTimeout) clearTimeout(exitTimeout);
  if (hideTimeout) clearTimeout(hideTimeout);

  // Stop video playback and reset src to prevent resource leaks
  cleanupVideo();

  // Cancel any active speech immediately
  if (window.speechSynthesis) {
    window.speechSynthesis.cancel();
  }

  // Fetch active configuration to guarantee sizing/position properties are up-to-date
  const config = await window.api.getConfig();

  // Apply configuration options (size, transparent bg, text size)
  applyConfigOptions(config);

  // Pop sound if enabled
  if (data.soundEnabled) {
    playNotificationSound();
  }

  // Text-To-Speech if enabled
  if (data.ttsEnabled) {
    // Elegant 250ms offset to let the blip sound play clearly before the voice starts
    setTimeout(() => {
      speakMessage(data.text);
    }, data.soundEnabled ? 250 : 0);
  }

  // Populate data
  memeAuthor.textContent = data.author || 'Anonyme';
  memeCaption.textContent = data.text || '';

  // Manage caption visibility if empty
  if (!data.text || data.text.trim() === '') {
    memeCaption.style.display = 'none';
  } else {
    memeCaption.style.display = 'block';
  }

  // Helper to trigger entry and exit animations
  const triggerAnimations = () => {
    // Reset classes while keeping option classes
    memeCard.className = 'meme-card';
    if (config.transparentBg) memeCard.classList.add('transparent-bg');
    if (config.largeText) memeCard.classList.add('large-text');

    // Select entry animation style
    const animClass = config.animation === 'slide' ? 'animate-slide-in' : 'animate-fade-in';
    memeCard.classList.add(animClass);

    // Schedule exit animation (400ms before total duration to allow fade-out)
    const totalDurationMs = config.duration * 1000;
    const fadeOutStartMs = Math.max(500, totalDurationMs - 400);

    exitTimeout = setTimeout(() => {
      memeCard.className = 'meme-card animate-fade-out';
      if (config.transparentBg) memeCard.classList.add('transparent-bg');
      if (config.largeText) memeCard.classList.add('large-text');
    }, fadeOutStartMs);

    // Schedule total hiding of element
    hideTimeout = setTimeout(() => {
      memeCard.classList.add('hidden');
      cleanupVideo();
    }, totalDurationMs);
  };

  // Check if target URL represents a video format
  const isVideo = data.url && /\.(mp4|webm|mov|avi|mkv|ogv)($|\?)/i.test(data.url);

  if (isVideo) {
    memeImage.classList.add('hidden');
    memeVideo.classList.remove('hidden');

    memeVideo.oncanplay = () => {
      memeVideo.oncanplay = null; // Unbind to prevent multiple triggers
      triggerAnimations();
    };

    memeVideo.onerror = () => {
      memeVideo.onerror = null;
      console.error('Failed to load video meme:', data.url);
      cleanupVideo();
    };

    memeVideo.muted = !data.soundEnabled;
    memeVideo.src = data.url;
    memeVideo.load();
    memeVideo.play().catch((err) => {
      console.warn('Auto-playback failed or interrupted. playsinline will recover.', err);
    });
  } else {
    memeVideo.classList.add('hidden');
    memeImage.classList.remove('hidden');

    memeImage.onload = () => {
      memeImage.onload = null; // Unbind to prevent multiple triggers
      triggerAnimations();
    };

    memeImage.onerror = () => {
      memeImage.onerror = null;
      console.error('Failed to load image meme:', data.url);
    };

    memeImage.src = data.url;
  }
});

// Load and apply initial style configuration on startup
window.addEventListener('DOMContentLoaded', async () => {
  try {
    // Warm up the Web Speech API voices cache
    if (window.speechSynthesis) {
      window.speechSynthesis.getVoices();
    }
    const config = await window.api.getConfig();
    applyConfigOptions(config);
  } catch (err) {
    console.error('Failed to load initial overlay configuration:', err);
  }
});
