# Nexus Overlay 

<p align="center">
  <img src="src/config/logo.png" alt="Nexus Logo" width="120" height="120" style="border-radius: 12px; border: 1.5px solid #334155;">
</p>

<h1 align="center">Nexus Overlay </h1>

<p align="center">
  <strong>Instantly display your Discord memes in real-time on your desktop with a smooth, secure, and fully customizable overlay.</strong>
</p>

<p align="center">
  <a href="https://github.com/LeigerMax/Nexus-Overlay/releases"><img src="https://img.shields.io/github/v/release/LeigerMax/Nexus-Overlay?color=6366F1&label=Version" alt="Version"></a>
  <img src="https://img.shields.io/badge/License-MIT-06B6D4" alt="License">
  <img src="https://img.shields.io/badge/Platform-Windows-blue" alt="Platform">
  <img src="https://img.shields.io/badge/Microsoft_Store-In_Certification-EC4899?logo=microsoft" alt="Microsoft Store Status">
</p>

<p align="center">
  🌐 <strong><a href="README_FR.md">Version Française ici</a></strong>
</p>

---

> [!NOTE]
> 🛍️ **Microsoft Store**: The application is currently **under review** by Microsoft teams for release on the official Microsoft Store!

**Nexus Overlay** is the official desktop companion application for the [Nexus Discord Bot](https://github.com/LeigerMax/Nexus_Discord_Bot) ecosystem. Powered by ultra-fast WebSocket synchronization (Socket.io), images, GIFs, and videos shared on your Discord servers by your communities are projected instantly onto your desktop—layered on top of your windows or games, all packaged in a beautiful **Cyber-Minimalist** and high-performance design.

---

## 🔮 Key Features

* **⚡ Instant Synchronization**: Connects in real-time via WebSockets to your central server to receive and render Discord media without latency.
* **🎮 Perfect Click-Through Overlay**: The meme cards are rendered borderless, transparent, and never intercept mouse clicks while gaming.
* **🔮 Premium Cyber-Minimalist Design**: A premium glassmorphic configuration panel using CSS `backdrop-filter: blur(10px)` aligning with the official Nexus design tokens.
* **🗣️ Text-To-Speech (TTS)**: Automatically reads aloud the caption/text associated with incoming memes (Twitch donation style).
* **🔔 Native Pop Audio**: Elegant ascending notification glissando generated dynamically in real-time via the **Web Audio API** (avoiding heavy external assets).
* **🛡️ Hardened Security Sandbox**:
  * **Process Sandboxing**: Renderers run in an OS-level restricted sandbox.
  * **Zero Permissions**: Completely blocked from accessing hardware sensors (webcam, microphone, geolocation).
  * **Content Security Policy (CSP)**: Robust protection against script injections and XSS.
* **📦 Microsoft Store Ready**: Fully pre-configured for `.appx` / `.msix` compilation.

---

## 📂 Project Structure

```text
Nexus-Overlay/
├── build/                 # Packaging resources (Store tile icons)
├── dist/                  # Generated compilation binaries (.appx for Store submission)
├── src/
│   ├── main.js            # Main Process (security handles, IPC, socket.io client)
│   ├── preload.js         # Isolated IPC Context Bridge (no memory leaks)
│   ├── config/            # Configuration Panel GUI
│   │   ├── index.html     # HTML structure and CSP rules for config
│   │   ├── style.css      # Design tokens, variables & typography
│   │   └── renderer.js    # Sync controllers and DOM logic
│   └── overlay/           # Transparent Meme Overlay window
│       ├── index.html     # HTML structure and CSP rules for overlay
│       ├── style.css      # Slide/fade animations and transparency layout
│       └── renderer.js    # Media render, TTS, and Web Audio play
├── package.json           # Scripts, dependencies, and Microsoft Store credentials
└── UI Component Rules.md  # Visual rules and design charter of the Nexus brand
```

---

## 🔌 Server Integration & WebSocket Protocol

**Nexus Overlay** relies on real-time bi-directional WebSockets powered by **Socket.io**. To push a meme onto the users' overlay, your central server (hosting the Discord Bot) must emit a specific event.

### 📡 WebSocket Event
* **Event Name**: `diffuser_meme`
* **Payload Format (JSON)**:

```json
{
  "url": "https://images.unsplash.com/photo-1531297484001-80022131f5a1?q=80&w=600",
  "text": "When the code compiles on the first try! 🚀",
  "author": "Developer#1337"
}
```

### 📋 Fields details:
* `url` (String, required): Direct HTTPS link to the image, GIF, or video (supported render formats: `.png`, `.jpg`, `.jpeg`, `.gif`, `.mp4`, `.webm`, `.mov`, etc.).
* `text` (String, optional): Caption or textual description accompanying the meme (triggers the overlay caption display and the Text-to-Speech synthesizer).
* `author` (String, optional): Username or Discord tag of the user who shared the meme (displayed in the top badge).

### 💻 Server Integration Example (Node.js / Socket.io)

Here is a simple Node.js WebSocket server boilerplate showing how to broadcast an event when your Discord bot triggers it:

```javascript
const http = require('http');
const { Server } = require('socket.io');

const server = http.createServer();
const io = new Server(server, {
  cors: { origin: "*" }
});

io.on('connection', (socket) => {
  console.log(`Overlay connected: ${socket.id}`);
  
  socket.on('disconnect', () => {
    console.log(`Overlay disconnected: ${socket.id}`);
  });
});

// Trigger this function inside your Discord Bot logic (e.g. messageCreate event handler)
function broadcastMemeToOverlays(mediaUrl, caption, discordAuthor) {
  io.emit('diffuser_meme', {
    url: mediaUrl,
    text: caption,
    author: discordAuthor
  });
  console.log('Meme successfully broadcasted to all connected desktop overlays!');
}

server.listen(3000, () => {
  console.log('WebSocket Server listening on port 3000');
});
```

---

## 🛠️ Local Installation & Development

### Prerequisites
* [Node.js](https://nodejs.org/) (Version 18+ recommended)
* [Git](https://git-scm.com/)

### Step 1: Clone the repository
```bash
git clone https://github.com/LeigerMax/Nexus-Overlay.git
cd Nexus-Overlay
```

### Step 2: Install dependencies
```bash
npm install
```

### Step 3: Launch the app in dev mode
```bash
npm run dev
```


---

## 📝 License
This project is licensed under the **MIT License**. See the license file for details.

---

## 🔗 Contact & Links
* **Developer**: [LeigerMax (Allmaxou)](https://github.com/LeigerMax/)
* **Official Discord Bot**: [GitHub Nexus_Discord_Bot](https://github.com/LeigerMax/Nexus_Discord_Bot)
* **Desktop App Repository**: [GitHub Nexus-Overlay](https://github.com/LeigerMax/Nexus-Overlay)