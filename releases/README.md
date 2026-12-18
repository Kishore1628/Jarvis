# Jarvis project information

**Project:** Jarvis  
**Version:** 1.0.0  
**Type:** Privacy-first personal AI assistant foundation  
**Platforms:** Windows 32-bit (x86), Windows 64-bit (x64), and Android

## Release files

- `Jarvis-Win32.exe` — 32-bit Windows installer
- `Jarvis-Win64.exe` — 64-bit Windows installer
- `Jarvis.apk` — Android debug application package

## Project description

Jarvis is a futuristic, responsive personal assistant experience for Windows and Android. It combines an animated voice interface, a command center, quick actions, focus mode, Do Not Disturb, local privacy checks, and a dedicated privacy center.

The shared app is built with React, TypeScript, and Vite. Windows packaging uses Electron and electron-builder. Android packaging uses Capacitor with a native `JarvisVoice` speech-recognition bridge.

## Privacy and permissions

- Jarvis does not read or save personal files, credentials, messages, browsing history, or audio recordings.
- Commands and preferences are kept in memory for the current session only.
- Microphone access is opt-in. Local detection uses microphone level only and does not transcribe speech.
- Device speech recognition is optional and may be processed by the device or browser provider under that provider's privacy terms.
- The Android manifest does not declare network, storage, location, or contacts permissions. It declares microphone and WebView audio-capture permissions only.
- Native system actions are limited to explicit allowlisted operations; Jarvis does not provide arbitrary shell execution or unrestricted device control.

## Build information

- Application ID: `com.jarvis.assistant`
- Windows packaging: NSIS installers and ZIP packages for `ia32` and `x64`
- Android package: debug APK built with Java 17 and the Android SDK
- Reproducible builds: `.github/workflows/build.yml`

## Privacy note

This is an assistant foundation, not a grant of unrestricted control over a device. Device speech processing is disclosed separately from Jarvis's local detection mode.
