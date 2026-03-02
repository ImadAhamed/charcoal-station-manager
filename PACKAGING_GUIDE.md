# PWA Builder Packaging Guide

This guide explains how to use **PWA Builder** to package your Charcoal Station app for Windows (MSIX/EXE), Android (APK), and other platforms.

---

## What is PWA Builder?

PWA Builder is a Microsoft tool that converts Progressive Web Apps into native packages for:
- **Windows** - MSIX installer (Microsoft Store ready)
- **Android** - APK (Google Play ready)
- **iOS** - IPA (App Store ready)
- **Meta Quest** - VR app

---

## Step 1: Prepare Your PWA

Your app is already configured with all required PWA files:

| File | Purpose |
|------|---------|
| `public/manifest.json` | App manifest with icons, shortcuts, metadata |
| `public/icon-192.png` | App icon (192x192) |
| `public/icon-512.png` | App icon (512x512) |
| `public/browserconfig.xml` | Windows tile configuration |
| `src/app/layout.tsx` | Meta tags for PWA |
| `next.config.ts` | Service worker configuration (next-pwa) |

---

## Step 2: Deploy Your App Online

PWA Builder requires your app to be hosted online. Deploy to any platform:

### Option A: Vercel (Recommended)
```bash
# Install Vercel CLI
npm i -g vercel

# Deploy
vercel

# Note your URL (e.g., https://charcoal-station.vercel.app)
```

### Option B: Netlify
```bash
# Install Netlify CLI
npm i -g netlify-cli

# Build and deploy
bun run build
netlify deploy --prod
```

### Option C: Any Web Host
Upload your built app files to any web hosting service.

---

## Step 3: Use PWA Builder

### Method 1: PWA Builder Website (Easiest)

1. **Go to**: https://www.pwabuilder.com/

2. **Enter your URL**: Type your deployed app URL

3. **Click "Start"**: PWA Builder will analyze your PWA

4. **Review the Report**: Check for any missing requirements
   - ✅ Manifest (required)
   - ✅ Service Worker (required)
   - ✅ HTTPS (required)
   - ✅ Icons (required)

5. **Package for Your Platform**:
   - Click **"Windows"** → Download MSIX package
   - Click **"Android"** → Download APK or AAB
   - Click **"iOS"** → Download IPA (requires Mac to build)

### Method 2: PWA Builder CLI

```bash
# Install PWA Builder CLI
npm install -g @microsoft/pwabuilder

# Analyze your PWA
pwabuilder https://your-app-url.com

# Generate Windows package
pwabuilder https://your-app-url.com --platform windows

# Generate Android package
pwabuilder https://your-app-url.com --platform android
```

---

## Windows Package Details

PWA Builder generates **MSIX** packages for Windows:

| File | Description |
|------|-------------|
| `CharcoalStation_x.x.x_x64.msix` | Windows installer |
| `CharcoalStation_x.x.x_x64.cer` | Certificate (for testing) |

### Installing MSIX Without Store

1. **Right-click** the MSIX file
2. Select **"Properties"**
3. Check **"Unblock"** (if present)
4. **Right-click** → **"Install"**
5. Or use PowerShell:
   ```powershell
   Add-AppxPackage CharcoalStation.msix
   ```

### For Sideloading (No Store)

You need to sign the package. Options:

**Option A: Self-signed (Testing only)**
```powershell
# Create certificate
New-SelfSignedCertificate -Type CodeSigningCert -Subject "CN=Charcoal Station" -CertStoreLocation Cert:\CurrentUser\My

# Sign the package
SignTool sign /fd SHA256 /a CharcoalStation.msix
```

**Option B: PWA Builder handles this**
- PWA Builder provides test certificates
- Users install certificate first, then the app

---

## Android Package Details

PWA Builder generates **APK** or **AAB** (Android App Bundle):

| File | Description |
|------|-------------|
| `app-release.apk` | Direct install APK |
| `app-release.aab` | For Google Play Store |

### Installing APK Without Play Store

1. Transfer APK to Android device
2. Open **Settings** → **Security**
3. Enable **"Install unknown apps"** or **"Unknown sources"**
4. Open the APK file
5. Tap **"Install"**

### Signing Android APK

For distribution, sign your APK:

```bash
# Generate keystore
keytool -genkey -v -keystore charcoal-station.keystore -alias charcoal-station -keyalg RSA -keysize 2048 -validity 10000

# PWA Builder can sign during generation
# Upload your keystore to PWA Builder
```

---

## PWA Builder Checklist

Ensure these before using PWA Builder:

### Required
- [x] ✅ **Manifest** (`manifest.json`) - Your app has this
- [x] ✅ **Service Worker** - Enabled via next-pwa
- [x] ✅ **HTTPS** - Required (Vercel/Netlify provide this)
- [x] ✅ **Icons** - 192x192 and 512x192 PNG icons

### Recommended
- [x] ✅ **Screenshots** - Add to manifest for store listings
- [x] ✅ **Shortcuts** - Quick actions (you have these)
- [x] ✅ **Theme Color** - Status bar color (orange #f97316)
- [x] ✅ **Background Color** - Splash screen color

### Optional (for stores)
- [ ] **Privacy Policy URL**
- [ ] **Category Selection**
- [ ] **Age Rating**

---

## Quick Commands

```bash
# 1. Build your app
bun run build

# 2. Deploy to Vercel
vercel --prod

# 3. Go to PWA Builder
# https://www.pwabuilder.com/
# Enter your URL and download packages
```

---

## File Structure (Already Set Up)

```
charcoal-station-business-manager/
├── public/
│   ├── manifest.json        # PWA manifest ✅
│   ├── icon-192.png         # App icon ✅
│   ├── icon-512.png         # App icon ✅
│   └── browserconfig.xml    # Windows tiles ✅
├── src/app/
│   └── layout.tsx           # PWA meta tags ✅
└── next.config.ts           # Service worker config ✅
```

---

## Troubleshooting

### PWA Builder Says Missing Service Worker
- Ensure you've built the app: `bun run build`
- Check `public/sw.js` exists after build
- Deploy the built version, not dev server

### PWA Builder Says Missing Manifest
- Verify `public/manifest.json` exists
- Check manifest is accessible at `/manifest.json`
- Ensure `src/app/layout.tsx` has `<link rel="manifest">`

### Windows App Won't Install
- Run PowerShell as Administrator
- Enable Developer Mode in Windows Settings
- Install the provided certificate first

### Android App Won't Install
- Enable "Install from unknown sources"
- Check APK isn't corrupted (redownload)
- Ensure enough storage space

---

## Additional Resources

- **PWA Builder**: https://www.pwabuilder.com/
- **PWA Builder Docs**: https://docs.pwabuilder.com/
- **Microsoft PWA Docs**: https://learn.microsoft.com/en-us/microsoft-edge/progressive-web-apps-chromium/
- **Web.dev PWA**: https://web.dev/progressive-web-apps/

---

## Summary

1. **Deploy** your app online (Vercel, Netlify, etc.)
2. **Visit** https://www.pwabuilder.com/
3. **Enter** your app URL
4. **Download** packages for Windows, Android, etc.
5. **Distribute** directly or upload to stores

Your PWA is fully configured and ready for PWA Builder!
