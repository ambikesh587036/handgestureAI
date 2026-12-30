# GESTUREX – AI Hand Control Studio

Control your computer cursor and play a synthesized 6-string acoustic guitar using only hand and finger gestures in front of your webcam—zero extra hardware required.

## Features

- **Real-Time Hand Tracking** — Powered by `@mediapipe/tasks-vision` Hand Landmarker (21 landmarks, dual-hand support, GPU delegate with CPU fallback).
- **Privacy-First Local AI** — Webcam frames are processed 100% locally in your browser; nothing is uploaded anywhere.
- **Virtual Guitar Studio**
  - Interactive 6-string acoustic guitar (standard `E2 - A2 - D3 - G3 - B3 - E4` tuning).
  - Real-time Karplus-Strong plucked string synthesis via Web Audio API with body resonance EQ and stereo panning.
  - Webcam index & middle finger string-crossing detection with live glowing overlay lines.
  - Chord voicings: `OPEN`, `C`, `G`, `D`, `Am`, `Em`.
  - Built-in **Guitar Tuner** reference tones and **Chord Progression Practice Mode**.
  - Master volume control and mute shortcut (`M`).
- **AI Virtual Mouse Control**
  - Move Cursor (index finger) with velocity-adaptive smoothing and jitter reduction.
  - Left Click (index-thumb pinch), Right Click (middle-thumb pinch), Double Click (two quick pinches).
  - Drag & Drop (hold index-thumb pinch while moving).
  - Vertical Scroll (two fingers: index + middle).
  - Pause Control (hold closed fist) & Resume Control (open palm).
  - Interactive in-browser air-cursor sandbox + optional **Python OS Companion Bridge** for true system-wide cursor control.
- **Gesture Settings & Calibration** — Live pinch distance meter, adjustable thresholds, smoothing, sensitivity, scroll speed, skeleton overlay toggles, and sound effects.
- **Keyboard Shortcuts** — `1–5` switch pages, `Space` start/stop camera, `M` mute/unmute audio.

## Installation & Run Locally

### 1. Start the Web Application

```bash
npm install
npm run dev
```

Open the local URL shown in the terminal (default: `http://localhost:5173`).

### 2. Build for Production

```bash
npm run build
npm run preview
```

### 3. Optional: Enable OS-Level Mouse Cursor Control

Because web browsers sandbox direct OS mouse control, use the included Python companion script for system-wide cursor movement and clicks:

```bash
pip install -r companion/requirements.txt
python companion/mouse_bridge.py
```

Then open **AI Virtual Mouse** (or **Gesture Settings**) in GESTUREX and click **Connect OS Bridge**.

> **Safety Note:** Move your physical mouse rapidly to the top-left corner of the screen to trigger PyAutoGUI's built-in fail-safe.

## Project Structure

```text
├── companion/
│   ├── mouse_bridge.py         # Optional Python WebSocket -> OS mouse bridge
│   └── requirements.txt
├── src/
│   ├── audio/
│   │   └── guitarEngine.ts     # Web Audio API Karplus-Strong guitar & FX synth
│   ├── components/
│   │   ├── HandCameraFeed.tsx  # Live webcam + 21-landmark neon skeleton overlay
│   │   └── Sidebar.tsx         # Futuristic navigation rail & telemetry
│   ├── context/
│   │   └── StudioContext.tsx   # MediaPipe lifecycle, shortcuts, companion bridge
│   ├── gesture/
│   │   └── gestureEngine.ts    # Hand gesture recognition & cursor smoothing
│   ├── pages/
│   │   ├── DashboardPage.tsx
│   │   ├── GuitarStudioPage.tsx
│   │   ├── VirtualMousePage.tsx
│   │   ├── SettingsPage.tsx
│   │   └── TutorialPage.tsx
│   ├── types/
│   │   └── gesture.ts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── package.json
└── vite.config.ts
```
