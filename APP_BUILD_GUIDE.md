# Installing & Building the Cricket: Classroom Edition App

## Option 1: Instant App Install (Recommended — Zero Build Needed!)
Your game is already a full **Progressive Web App (PWA)** with standalone full-screen mode, custom app icon, and service worker!

- **Android (Chrome / Brave / Edge):**
  1. Open `https://cricketgame-3x6a.onrender.com`
  2. Tap the **Install App** button on the home screen (or menu `⋮` → **Install app** / **Add to Home screen**).
- **iPhone / iPad (Safari):**
  1. Open `https://cricketgame-3x6a.onrender.com`
  2. Tap **Share** → **Add to Home Screen**.
- **Windows / Mac (Chrome / Edge):**
  1. Click the install icon in the address bar (or the **Install App** button inside the lobby).

## Option 2: Build an Android `.apk` (Using Capacitor)
If you want a standalone `.apk` file to share directly via WhatsApp:

```powershell
# 1. Install Capacitor CLI + Android platform (requires Android Studio installed)
npm install -D @capacitor/cli
npm install @capacitor/core @capacitor/android

# 2. Initialize & sync using the included capacitor.config.json
npx cap add android
npx cap sync android

# 3. Open in Android Studio and click: Build -> Build Bundle(s) / APK(s) -> Build APK(s)
npx cap open android
```

Because `capacitor.config.json` points `server.url` to `https://cricketgame-3x6a.onrender.com`, your Android app **automatically gets every update** whenever code is pushed to GitHub — no need to reinstall the APK!
