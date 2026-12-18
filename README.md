# Jarvis

Jarvis is a privacy-first personal assistant experience for **Windows (32-bit and 64-bit)** and **Android**. The interface is shared across platforms and built as a local-first app shell.

## What is included

- Futuristic, responsive Jarvis dashboard with an animated voice orb
- Text command center and `Ctrl/Cmd + K` command palette
- Focus mode, Do Not Disturb, local privacy checks, and session history
- Opt-in voice flows:
  - **Local detection** uses microphone level only and does not transcribe speech
  - **Device speech** uses the device/browser speech service; its privacy terms apply
- No file access, analytics, advertising identifiers, persistent tracking storage, or audio recording in Jarvis
- Electron Windows host with a narrow IPC allowlist (no arbitrary shell execution)
- Capacitor Android host with opt-in microphone/audio-capture permission and no storage or network permission

## Development

```bash
npm install
npm run dev
```

## Production build

```bash
npm run build
npm run build:windows   # Windows x86 + x64 NSIS installers and ZIP packages
npm run android:sync    # Copy the web build into the Android project
```

The Android project is in `android/`. Open it in Android Studio to build an APK/AAB. An Android SDK and Java 17 are required for that final native build. The web/PWA version can be installed directly from a modern browser.

A GitHub Actions workflow is included at `.github/workflows/build.yml`. It builds the Windows x86/x64 installers and the Android debug APK on provisioned runners and uploads them as artifacts. Use **Actions → Build Jarvis → Run workflow** after pushing this branch.

## Privacy model

Jarvis does not read or save personal files, credentials, messages, browsing history, or audio recordings. Commands and preferences are kept in memory for the current session only. Microphone access is always opt-in. Device speech recognition is explicitly disclosed because the device or browser provider may process audio under its own privacy policy; choose **Local detection only** for a no-transcription experience.

This is an assistant foundation, not a grant of unrestricted control over a device. Native system actions are limited to explicit, allowlisted operations.
