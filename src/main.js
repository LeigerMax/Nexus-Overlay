const { app, BrowserWindow, ipcMain, screen, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { io } = require('socket.io-client');

// Register global uncaught exception/rejection filters to prevent silent app crashes
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception in Main Process:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('Unhandled Rejection at:', promise, 'reason:', reason);
});

// Allow media autoplay with sound without requiring user interaction
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

// Windows instances
let configWindow = null;
let overlayWindow = null;

// Socket.io client instance
let socket = null;
let connectionStatus = 'disconnected'; // 'disconnected' | 'connecting' | 'connected'

// Config store setup
const configDir = app.getPath('userData');
const configFilePath = path.join(configDir, 'config.json');

const defaultConfig = {
  serverUrl: 'http://localhost:3000',
  connected: false,
  position: 'top-right',
  size: 350,
  duration: 6,
  animation: 'slide',
  soundEnabled: true,
  transparentBg: false,
  largeText: false,
  ttsEnabled: true,
  autoStartEnabled: false,
  configWidth: 760,
  configHeight: 580
};

let appConfig = { ...defaultConfig };

// Load config from disk
function loadConfig() {
  try {
    if (fs.existsSync(configFilePath)) {
      const data = fs.readFileSync(configFilePath, 'utf-8');
      appConfig = { ...defaultConfig, ...JSON.parse(data) };
    } else {
      saveConfigToDisk();
    }
  } catch (err) {
    console.error('Error loading config, using default:', err);
    appConfig = { ...defaultConfig };
  }
}

// Save config to disk
function saveConfigToDisk() {
  try {
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }
    fs.writeFileSync(configFilePath, JSON.stringify(appConfig, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving config to disk:', err);
  }
}

// Configure auto-start at login
function updateAutoStartSettings() {
  try {
    app.setLoginItemSettings({
      openAtLogin: !!appConfig.autoStartEnabled,
      path: process.execPath,
      args: ['--hidden']
    });
  } catch (err) {
    console.error('Failed to set login item settings:', err);
  }
}

// Calculate overlay size and position
function getOverlayBounds() {
  const primaryDisplay = screen.getPrimaryDisplay();
  const { width: screenWidth, height: screenHeight } = primaryDisplay.workArea;

  // Give the window ample width and height for padding + text (image is proportional inside)
  const winWidth = parseInt(appConfig.size) + 40;
  const winHeight = parseInt(appConfig.size) + 160;
  const margin = 24;

  let x = 0;
  let y = 0;

  switch (appConfig.position) {
    case 'top-left':
      x = margin;
      y = margin;
      break;
    case 'top-right':
      x = screenWidth - winWidth - margin;
      y = margin;
      break;
    case 'bottom-left':
      x = margin;
      y = screenHeight - winHeight - margin;
      break;
    case 'bottom-right':
      x = screenWidth - winWidth - margin;
      y = screenHeight - winHeight - margin;
      break;
    case 'center':
    default:
      x = Math.round((screenWidth - winWidth) / 2);
      y = Math.round((screenHeight - winHeight) / 2);
      break;
  }

  return {
    x: Math.round(x),
    y: Math.round(y),
    width: winWidth,
    height: winHeight
  };
}

// Update overlay positioning and size
function updateOverlayGeometry() {
  if (!overlayWindow) return;

  const bounds = getOverlayBounds();
  overlayWindow.setBounds({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height
  });
}

// Socket.io connection manager
function manageSocketConnection() {
  // If socket already exists, disconnect it
  if (socket) {
    socket.disconnect();
    socket = null;
  }

  if (!appConfig.connected || !appConfig.serverUrl) {
    setConnectionStatus('disconnected');
    return;
  }

  setConnectionStatus('connecting');

  try {
    socket = io(appConfig.serverUrl, {
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
      timeout: 10000,
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      setConnectionStatus('connected');
    });

    socket.on('disconnect', () => {
      setConnectionStatus('disconnected');
    });

    socket.on('connect_error', (error) => {
      console.error('Socket connection error:', error.message);
      setConnectionStatus('disconnected');
    });

    socket.on('diffuser_meme', (data) => {
      if (overlayWindow) {
        overlayWindow.webContents.send('show-meme', {
          ...data,
          duration: appConfig.duration,
          animation: appConfig.animation,
          soundEnabled: appConfig.soundEnabled,
          ttsEnabled: appConfig.ttsEnabled
        });
      }
    });

  } catch (err) {
    console.error('Failed to create socket client:', err);
    setConnectionStatus('disconnected');
  }
}

function setConnectionStatus(status) {
  connectionStatus = status;
  if (configWindow && !configWindow.isDestroyed()) {
    configWindow.webContents.send('connection-status', status);
  }
}

// Create Config Panel Window
function createConfigWindow() {
  configWindow = new BrowserWindow({
    width: appConfig.configWidth || 760,
    height: appConfig.configHeight || 580,
    resizable: true,
    autoHideMenuBar: true,
    title: 'Nexus Meme Overlay - Configuration',
    icon: path.join(__dirname, 'config', 'icon.png'), // placeholder support
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  });

  configWindow.loadFile(path.join(__dirname, 'config', 'index.html'));

  // Lock navigation to secure local files only
  configWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) {
      event.preventDefault();
    }
  });

  configWindow.on('closed', () => {
    configWindow = null;
    // When configuration is closed, close the overlay too (standard app closing)
    if (overlayWindow) {
      overlayWindow.close();
    }
  });

  // Open external links securely in the user's browser
  configWindow.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const parsedUrl = new URL(url);
      if (['http:', 'https:'].includes(parsedUrl.protocol)) {
        shell.openExternal(url);
      } else {
        console.warn('Blocked opening external link with unsafe protocol:', parsedUrl.protocol);
      }
    } catch (err) {
      console.error('Failed to parse window-open URL:', err);
    }
    return { action: 'deny' };
  });

  // Track window resizing and save custom size in real-time
  configWindow.on('resize', () => {
    if (configWindow) {
      const [width, height] = configWindow.getSize();
      appConfig.configWidth = width;
      appConfig.configHeight = height;
      saveConfigToDisk();
    }
  });
}

// Create Overlay Window
function createOverlayWindow() {
  const bounds = getOverlayBounds();

  overlayWindow = new BrowserWindow({
    x: bounds.x,
    y: bounds.y,
    width: bounds.width,
    height: bounds.height,
    transparent: true,
    frame: false,
    alwaysOnTop: true,
    hasShadow: false,
    skipTaskbar: true,
    resizable: false,
    focusable: false, // Ensures click-through and doesn't steal focus
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true
    }
  });

  overlayWindow.loadFile(path.join(__dirname, 'overlay', 'index.html'));

  // Lock navigation to secure local files only
  overlayWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) {
      event.preventDefault();
    }
  });

  // Ensure window is always click-through
  overlayWindow.setIgnoreMouseEvents(true);

  overlayWindow.on('closed', () => {
    overlayWindow = null;
  });
}

// Initialize application
app.whenReady().then(() => {
  const { session } = require('electron');
  // Enforce zero-permission model: completely block all hardware, notification, or geolocation requests
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    console.warn(`Blocked permission request for: ${permission}`);
    callback(false);
  });

  loadConfig();
  updateAutoStartSettings(); // Keep startup registration in sync
  createOverlayWindow();

  // If launched via system startup, remain hidden and skip configuration GUI
  const isHiddenStartup = process.argv.includes('--hidden');
  if (!isHiddenStartup) {
    createConfigWindow();
  }

  // Establish initial WebSocket connection after short delay
  setTimeout(() => {
    manageSocketConnection();
  }, 1000);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createOverlayWindow();
      createConfigWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Helper to validate and sanitize configuration data from the renderer
function validateConfig(config) {
  if (!config || typeof config !== 'object') return null;
  
  const validated = {};
  
  if (typeof config.serverUrl === 'string') validated.serverUrl = config.serverUrl.trim();
  if (typeof config.connected === 'boolean') validated.connected = config.connected;
  if (['top-left', 'top-right', 'bottom-left', 'bottom-right', 'center'].includes(config.position)) {
    validated.position = config.position;
  }
  if (typeof config.size === 'number' && !isNaN(config.size)) {
    validated.size = Math.max(200, Math.min(700, config.size));
  }
  if (typeof config.duration === 'number' && !isNaN(config.duration)) {
    validated.duration = Math.max(1, Math.min(30, config.duration));
  }
  if (['slide', 'fade'].includes(config.animation)) {
    validated.animation = config.animation;
  }
  if (typeof config.soundEnabled === 'boolean') validated.soundEnabled = config.soundEnabled;
  if (typeof config.ttsEnabled === 'boolean') validated.ttsEnabled = config.ttsEnabled;
  if (typeof config.transparentBg === 'boolean') validated.transparentBg = config.transparentBg;
  if (typeof config.largeText === 'boolean') validated.largeText = config.largeText;
  if (typeof config.autoStartEnabled === 'boolean') validated.autoStartEnabled = config.autoStartEnabled;
  if (typeof config.configWidth === 'number' && !isNaN(config.configWidth)) validated.configWidth = config.configWidth;
  if (typeof config.configHeight === 'number' && !isNaN(config.configHeight)) validated.configHeight = config.configHeight;
  
  return validated;
}

// IPC Handler registration
ipcMain.handle('get-config', () => {
  return appConfig;
});

ipcMain.handle('save-config', (event, rawConfig) => {
  const newConfig = validateConfig(rawConfig);
  if (!newConfig) {
    console.error('Invalid configuration schema sent to save-config');
    return { config: appConfig, status: connectionStatus };
  }

  const urlChanged = newConfig.serverUrl !== undefined && appConfig.serverUrl !== newConfig.serverUrl;
  const connectionStateChanged = newConfig.connected !== undefined && appConfig.connected !== newConfig.connected;
  const autoStartChanged = newConfig.autoStartEnabled !== undefined && appConfig.autoStartEnabled !== newConfig.autoStartEnabled;

  appConfig = { ...appConfig, ...newConfig };
  saveConfigToDisk();

  // Notify overlay window about config changes in real time
  if (overlayWindow) {
    overlayWindow.webContents.send('config-updated', appConfig);
  }

  // Apply startup registration update if modified
  if (autoStartChanged) {
    updateAutoStartSettings();
  }

  // If WebSocket settings changed, reconnect
  if (urlChanged || connectionStateChanged) {
    manageSocketConnection();
  } else {
    // If only geometrical properties changed, apply instantly
    updateOverlayGeometry();
  }

  // Return the active connection state status
  return { config: appConfig, status: connectionStatus };
});

ipcMain.on('trigger-test-meme', () => {
  if (overlayWindow) {
    overlayWindow.webContents.send('show-meme', {
      url: 'https://images.unsplash.com/photo-1531297484001-80022131f5a1?q=80&w=600&auto=format&fit=crop',
      text: 'Quand le bot Nexus fonctionne à la perfection sur ton écran ! 🚀✨',
      author: 'Développeur#1337',
      timestamp: new Date().toISOString(),
      duration: appConfig.duration,
      animation: appConfig.animation,
      soundEnabled: appConfig.soundEnabled,
      ttsEnabled: appConfig.ttsEnabled,
      isTest: true
    });
  }
});

ipcMain.on('close-app', () => {
  app.quit();
});
