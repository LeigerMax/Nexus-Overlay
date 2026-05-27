# Nexus Overlay 

<p align="center">
  <img src="src/config/logo.png" alt="Nexus Logo" width="120" height="120" style="border-radius: 12px; border: 1.5px solid #334155;">
</p>

<h1 align="center">Nexus Overlay </h1>

<p align="center">
  <strong>Affichez instantanément vos mèmes Discord en temps réel sur votre bureau grâce à un overlay fluide, sécurisé et entièrement personnalisable.</strong>
</p>

<p align="center">
  <a href="https://github.com/LeigerMax/Nexus-Overlay/releases"><img src="https://img.shields.io/github/v/release/LeigerMax/Nexus-Overlay?color=6366F1&label=Version" alt="Version"></a>
  <img src="https://img.shields.io/badge/License-MIT-06B6D4" alt="License">
  <img src="https://img.shields.io/badge/Platform-Windows-blue" alt="Platform">
  <img src="https://img.shields.io/badge/Microsoft_Store-En_cours_de_validation-EC4899?logo=microsoft" alt="Microsoft Store Status">
</p>

<p align="center">
  🌐 <strong><a href="README.md">English version here</a></strong>
</p>

---

> [!NOTE]
> 🛍️ **Microsoft Store** : L'application est actuellement **en cours de validation** auprès des équipes Microsoft pour sa publication sur le Microsoft Store !

**Nexus Overlay** est l'application de bureau compagnon officielle de l'écosystème [Nexus Discord Bot](https://github.com/LeigerMax/Nexus_Discord_Bot). Grâce à une synchronisation ultra-rapide par WebSockets (Socket.io), les images, GIF et vidéos partagés sur vos serveurs Discord par vos communautés s'affichent instantanément par-dessus vos fenêtres ou vos jeux, le tout enveloppé dans un design **Cyber-Minimaliste** et ultra-performant.

---

## 🔮 Fonctionnalités Clés

* **⚡ Synchronisation Instantanée** : Connexion temps réel par WebSockets à votre serveur central pour recevoir et projeter vos médias Discord sans latence.
* **🎮 Overlay Click-Through Parfait** : L'affichage des mèmes est entièrement transparent, sans bordures, et n'intercepte jamais les clics de votre souris en jeu pour ne pas gêner vos sessions de gaming.
* **🔮 Design Cyber-Minimaliste Premium** : Un panneau de configuration élégant s'appuyant sur le *glassmorphism* (fond flouté flou CSS `backdrop-filter: blur(10px)`) et la charte graphique officielle de la marque Nexus.
* **🗣️ Synthèse Vocale (TTS)** : Lecture automatique à voix haute des légendes et descriptions de vos mèmes reçus (type alertes de dons Twitch).
* **🔔 Notifications & Sons** : Signal sonore "pop" glissando agréable synthétisé en temps réel via la **Web Audio API** (sans ressources audio externes lourdes).
* **🛡️ Sécurité & Isolation Renforcées** :
  * **Sandbox Actif** : Processus de rendu exécutés dans un bac à sable système ultra-restreint.
  * **Zéro Permission** : Aucun accès à vos capteurs matériels (micro, webcam, localisation).
  * **Content Security Policy (CSP)** : Protection robuste contre les injections et XSS.
* **📦 Prêt pour le Microsoft Store** : Entièrement configuré pour le packaging `.appx` / `.msix`.

---

## 📂 Architecture du Projet

Le projet s'organise autour d'une architecture modulaire et sécurisée sous Electron :

```text
Nexus-Overlay/
├── build/                 # Ressources de packaging (Icône de tuiles Store)
├── dist/                  # Paquets compilés finaux (.appx pour le Store)
├── src/
│   ├── main.js            # Processus Principal (sécurisation, IPC, socket)
│   ├── preload.js         # Pont IPC isolé (Context Bridge sans fuites mémoire)
│   ├── config/            # Interface graphique du Panneau de Configuration
│   │   ├── index.html     # Structure HTML et règles CSP de configuration
│   │   ├── style.css      # Design Tokens, variables CSS & charte graphique
│   │   └── renderer.js    # Logique de synchronisation et contrôles UI
│   └── overlay/           # Interface graphique de l'Overlay de mème
│       ├── index.html     # Structure HTML et règles CSP de l'overlay
│       ├── style.css      # Animations CSS et gestion de transparence
│       └── renderer.js    # Rendu média, synthèse vocale, et Web Audio
├── package.json           # Scripts, dépendances et métadonnées Microsoft Store
└── UI Component Rules.md  # Charte visuelle et règles UX de l'écosystème Nexus
```

---

## 🔌 Intégration Serveur & Protocole WebSocket

L'application **Nexus Overlay** s'appuie sur une connexion bidirectionnelle temps réel via **Socket.io**. Pour envoyer un mème sur l'overlay des utilisateurs, votre serveur central (qui héberge le Bot Discord) doit émettre un événement spécifique.

### 📡 Événement WebSocket attendu
* **Nom de l'événement** : `diffuser_meme`
* **Format du Payload (JSON)** :

```json
{
  "url": "https://images.unsplash.com/photo-1531297484001-80022131f5a1?q=80&w=600",
  "text": "Quand le code compile du premier coup ! 🚀",
  "author": "Développeur#1337"
}
```

### 📋 Détail des champs :
* `url` (String, obligatoire) : URL directe HTTPS menant à l'image, au GIF ou à la vidéo (formats de rendu supportés : `.png`, `.jpg`, `.jpeg`, `.gif`, `.mp4`, `.webm`, `.mov`, etc.).
* `text` (String, facultatif) : Légende ou message textuel accompagnant le mème (utilisé pour l'affichage de la légende et la synthèse vocale TTS).
* `author` (String, facultatif) : Pseudonyme ou tag du membre Discord ayant partagé le mème (affiché dans le badge supérieur).

### 💻 Exemple d'intégration serveur (Node.js / Socket.io)

Voici un exemple simple de serveur WebSocket Node.js diffusant un mème à tous les overlays actifs connectés (à intégrer dans votre logique de Bot Discord) :

```javascript
const http = require('http');
const { Server } = require('socket.io');

const server = http.createServer();
const io = new Server(server, {
  cors: { origin: "*" }
});

io.on('connection', (socket) => {
  console.log(`Overlay connecté : ${socket.id}`);
  
  socket.on('disconnect', () => {
    console.log(`Overlay déconnecté : ${socket.id}`);
  });
});

// Fonction à appeler depuis le code de votre Bot Discord (ex: événement messageCreate)
function diffuserMemeVersOverlay(mediaUrl, legende, auteurDiscord) {
  io.emit('diffuser_meme', {
    url: mediaUrl,
    text: legende,
    author: auteurDiscord
  });
  console.log('Mème diffusé avec succès à tous les overlays !');
}

server.listen(3000, () => {
  console.log('Serveur WebSocket Nexus en écoute sur le port 3000');
});
```

---

## 🛠️ Installation & Lancement Local

### Prérequis
* [Node.js](https://nodejs.org/) (Version 18+ recommandée)
* [Git](https://git-scm.com/)

### Étape 1 : Cloner le dépôt
```bash
git clone https://github.com/LeigerMax/Nexus-Overlay.git
cd Nexus-Overlay
```

### Étape 2 : Installer les dépendances
```bash
npm install
```

### Étape 3 : Lancer l'application en mode développement
```bash
npm run dev
```

---

## 📝 Licence
Ce projet est sous licence **MIT**. Consulter le fichier de licence pour plus de détails.

---

## 🔗 Liens & Contact
* **Développeur** : [LeigerMax (Allmaxou)](https://github.com/LeigerMax/)
* **Bot Discord Officiel** : [GitHub Nexus_Discord_Bot](https://github.com/LeigerMax/Nexus_Discord_Bot)
* **Dépôt Application Desktop** : [GitHub Nexus-Overlay](https://github.com/LeigerMax/Nexus-Overlay)
