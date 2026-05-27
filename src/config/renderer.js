// References to DOM elements
const serverUrlInput = document.getElementById('server-url');
const connectionToggle = document.getElementById('connection-toggle');
const memePositionSelect = document.getElementById('meme-position');
const memeSizeInput = document.getElementById('meme-size');
const sizeValueText = document.getElementById('size-value');
const memeDurationSelect = document.getElementById('meme-duration');
const memeAnimationSelect = document.getElementById('meme-animation');
const soundToggle = document.getElementById('sound-toggle');
const ttsToggle = document.getElementById('tts-toggle');
const transparentBgToggle = document.getElementById('transparent-bg-toggle');
const largeTextToggle = document.getElementById('large-text-toggle');
const autostartToggle = document.getElementById('autostart-toggle');

const statusBadge = document.getElementById('status-badge');
const statusText = document.getElementById('status-text');

// Loaded config object copy
let activeConfig = {};
let isInitializing = true;

// Utility to update connection status badge UI
function updateStatusBadge(status) {
  // Reset classes
  statusBadge.className = 'status-badge';

  if (status === 'connected') {
    statusBadge.classList.add('connected');
    statusText.textContent = 'Connecté';
  } else if (status === 'connecting') {
    statusBadge.classList.add('connecting');
    statusText.textContent = 'Connexion...';
  } else {
    statusBadge.classList.add('disconnected');
    statusText.textContent = 'Déconnecté';
  }
}

// Read and apply configuration to controls
async function loadInitialConfig() {
  try {
    isInitializing = true;
    activeConfig = await window.api.getConfig();

    // Populate inputs
    serverUrlInput.value = activeConfig.serverUrl || '';
    connectionToggle.checked = !!activeConfig.connected;
    memePositionSelect.value = activeConfig.position || 'top-right';

    memeSizeInput.value = activeConfig.size || 350;
    sizeValueText.textContent = `${memeSizeInput.value}px`;

    memeDurationSelect.value = activeConfig.duration || 6;
    memeAnimationSelect.value = activeConfig.animation || 'slide';
    soundToggle.checked = !!activeConfig.soundEnabled;
    ttsToggle.checked = !!activeConfig.ttsEnabled;
    transparentBgToggle.checked = !!activeConfig.transparentBg;
    largeTextToggle.checked = !!activeConfig.largeText;
    autostartToggle.checked = !!activeConfig.autoStartEnabled;

    isInitializing = false;
  } catch (err) {
    console.error('Failed to load initial configuration:', err);
    isInitializing = false;
  }
}

// Collect values from UI and trigger background config save
async function saveActiveConfig() {
  if (isInitializing) return;

  const newConfig = {
    serverUrl: serverUrlInput.value.trim(),
    connected: connectionToggle.checked,
    position: memePositionSelect.value,
    size: parseInt(memeSizeInput.value),
    duration: parseInt(memeDurationSelect.value),
    animation: memeAnimationSelect.value,
    soundEnabled: soundToggle.checked,
    ttsEnabled: ttsToggle.checked,
    transparentBg: transparentBgToggle.checked,
    largeText: largeTextToggle.checked,
    autoStartEnabled: autostartToggle.checked
  };

  try {
    const response = await window.api.saveConfig(newConfig);
    activeConfig = response.config;
    updateStatusBadge(response.status);
  } catch (err) {
    console.error('Error saving updated configuration:', err);
  }
}

// Input listeners
serverUrlInput.addEventListener('input', () => {
  // Standard debounce/delay for input to avoid thrashing connection
  clearTimeout(serverUrlInput.timeoutId);
  serverUrlInput.timeoutId = setTimeout(saveActiveConfig, 800);
});

connectionToggle.addEventListener('change', saveActiveConfig);
memePositionSelect.addEventListener('change', saveActiveConfig);
memeDurationSelect.addEventListener('change', saveActiveConfig);
memeAnimationSelect.addEventListener('change', saveActiveConfig);
soundToggle.addEventListener('change', saveActiveConfig);
ttsToggle.addEventListener('change', saveActiveConfig);
transparentBgToggle.addEventListener('change', saveActiveConfig);
largeTextToggle.addEventListener('change', saveActiveConfig);
autostartToggle.addEventListener('change', saveActiveConfig);

memeSizeInput.addEventListener('input', (e) => {
  sizeValueText.textContent = `${e.target.value}px`;
});

memeSizeInput.addEventListener('change', saveActiveConfig);

// WebSocket status listener
window.api.onConnectionStatus((status) => {
  updateStatusBadge(status);
});


// Startup hook
window.addEventListener('DOMContentLoaded', () => {
  loadInitialConfig();
});
