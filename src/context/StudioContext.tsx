import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import {
  CalibrationSettings,
  DEFAULT_SETTINGS,
  GestureSnapshot,
  GuitarChordName,
  StudioPage,
  TrackedHand,
} from '../types/gesture';
import { GestureController, GESTURE_LABELS } from '../gesture/gestureEngine';
import { guitarEngine } from '../audio/guitarEngine';

interface MouseEventLog {
  id: number;
  label: string;
  timestamp: string;
  kind: 'left' | 'right' | 'double' | 'drag' | 'scroll' | 'pause' | 'resume';
}

interface StudioContextValue {
  page: StudioPage;
  setPage: (page: StudioPage) => void;
  settings: CalibrationSettings;
  updateSettings: (patch: Partial<CalibrationSettings>) => void;
  resetSettings: () => void;

  // Tracking & webcam
  isTracking: boolean;
  isLoadingModel: boolean;
  modelReady: boolean;
  cameraPermission: 'idle' | 'granted' | 'denied' | 'error';
  cameraError: string | null;
  startTracking: () => Promise<void>;
  stopTracking: () => void;
  videoRef: React.RefObject<HTMLVideoElement | null>;

  // Telemetry & live state
  hands: TrackedHand[];
  gesture: GestureSnapshot;
  fps: number;
  latencyMs: number;
  isMuted: boolean;
  toggleMute: () => void;

  // Mouse mode extras
  mouseLogs: MouseEventLog[];
  clearMouseLogs: () => void;
  companionConnected: boolean;
  toggleMousePause: () => void;

  // Guitar mode shared chord state
  activeChord: GuitarChordName;
  setActiveChord: (chord: GuitarChordName) => void;
}

const SETTINGS_STORAGE_KEY = 'gesturex_settings_v1';

const INITIAL_GESTURE: GestureSnapshot = {
  type: 'IDLE',
  label: GESTURE_LABELS.IDLE,
  confidence: 0,
  hand: null,
  pinchIndexDist: 1,
  pinchMiddleDist: 1,
  cursor: { x: 0.5, y: 0.5 },
  scrollDelta: 0,
  isPaused: false,
  isDragging: false,
  fistHoldProgress: 0,
  timestamp: 0,
};

const StudioContext = createContext<StudioContextValue | null>(null);

export const StudioProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [page, setPageState] = useState<StudioPage>('dashboard');
  const [settings, setSettings] = useState<CalibrationSettings>(() => {
    try {
      const saved = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (saved) return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
    } catch {
      // ignore storage errors
    }
    return DEFAULT_SETTINGS;
  });

  const [isTracking, setIsTracking] = useState(false);
  const [isLoadingModel, setIsLoadingModel] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [cameraPermission, setCameraPermission] = useState<'idle' | 'granted' | 'denied' | 'error'>('idle');
  const [cameraError, setCameraError] = useState<string | null>(null);

  const [hands, setHands] = useState<TrackedHand[]>([]);
  const [gesture, setGesture] = useState<GestureSnapshot>(INITIAL_GESTURE);
  const [fps, setFps] = useState(0);
  const [latencyMs, setLatencyMs] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [mouseLogs, setMouseLogs] = useState<MouseEventLog[]>([]);
  const [companionConnected, setCompanionConnected] = useState(false);
  const [activeChord, setActiveChord] = useState<GuitarChordName>('OPEN');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);
  const controllerRef = useRef(new GestureController());
  const settingsRef = useRef(settings);
  const pageRef = useRef(page);
  const wsRef = useRef<WebSocket | null>(null);
  const frameCounterRef = useRef({ count: 0, lastTs: performance.now() });
  const logIdRef = useRef(1);

  useEffect(() => {
    settingsRef.current = settings;
    guitarEngine.setVolume(settings.masterVolume);
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  useEffect(() => {
    pageRef.current = page;
  }, [page]);

  const setPage = useCallback((next: StudioPage) => {
    setPageState(next);
    if (settingsRef.current.soundEffects) {
      guitarEngine.playFx('mode');
    }
  }, []);

  const updateSettings = useCallback((patch: Partial<CalibrationSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      guitarEngine.setMuted(next);
      return next;
    });
  }, []);

  const pushMouseLog = useCallback((label: string, kind: MouseEventLog['kind']) => {
    const time = new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' });
    setMouseLogs((prev) => [{ id: logIdRef.current++, label, timestamp: time, kind }, ...prev].slice(0, 12));
  }, []);

  const clearMouseLogs = useCallback(() => setMouseLogs([]), []);

  const toggleMousePause = useCallback(() => {
    const nextPaused = !gesture.isPaused;
    controllerRef.current.setPaused(nextPaused);
    setGesture((prev) => ({ ...prev, isPaused: nextPaused }));
    pushMouseLog(nextPaused ? 'Control Paused (Manual)' : 'Control Resumed (Manual)', nextPaused ? 'pause' : 'resume');
    if (settingsRef.current.soundEffects) {
      guitarEngine.playFx(nextPaused ? 'pause' : 'resume');
    }
  }, [gesture.isPaused, pushMouseLog]);

  // Companion WebSocket bridge for OS-level mouse control
  useEffect(() => {
    if (!settings.enableCompanionBridge) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      setCompanionConnected(false);
      return;
    }

    let ws: WebSocket | null = null;
    try {
      ws = new WebSocket(settings.companionUrl);
      ws.onopen = () => setCompanionConnected(true);
      ws.onclose = () => setCompanionConnected(false);
      ws.onerror = () => setCompanionConnected(false);
      wsRef.current = ws;
    } catch {
      setCompanionConnected(false);
    }

    return () => {
      ws?.close();
      wsRef.current = null;
      setCompanionConnected(false);
    };
  }, [settings.enableCompanionBridge, settings.companionUrl]);

  const sendToCompanion = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const ensureModel = useCallback(async () => {
    if (landmarkerRef.current) return landmarkerRef.current;
    setIsLoadingModel(true);
    try {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm'
      );
      const landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'GPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
        minHandDetectionConfidence: 0.5,
        minHandPresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });
      landmarkerRef.current = landmarker;
      setModelReady(true);
      return landmarker;
    } catch (gpuErr) {
      // Fallback to CPU delegate if WebGL GPU delegate isn't available
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.22-rc.20250304/wasm'
      );
      const landmarker = await HandLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
          delegate: 'CPU',
        },
        runningMode: 'VIDEO',
        numHands: 2,
      });
      landmarkerRef.current = landmarker;
      setModelReady(true);
      return landmarker;
    } finally {
      setIsLoadingModel(false);
    }
  }, []);

  const stopTracking = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    controllerRef.current.reset();
    setIsTracking(false);
    setHands([]);
    setFps(0);
    setLatencyMs(0);
    setGesture(INITIAL_GESTURE);
  }, []);

  const startLoop = useCallback(() => {
    const loop = () => {
      const video = videoRef.current;
      const landmarker = landmarkerRef.current;

      if (video && landmarker && video.readyState >= 2) {
        const now = performance.now();
        if (video.currentTime !== lastVideoTimeRef.current) {
          lastVideoTimeRef.current = video.currentTime;
          const t0 = performance.now();
          const result = landmarker.detectForVideo(video, now);
          const detectMs = performance.now() - t0;

          const detectedHands: TrackedHand[] = (result.landmarks ?? []).map((lm, i) => {
            const rawLabel = result.handednesses?.[i]?.[0]?.categoryName;
            const handedness = rawLabel === 'Left' ? 'Left' : 'Right';
            const score = result.handednesses?.[i]?.[0]?.score ?? 0.9;
            return {
              handedness,
              score,
              landmarks: lm.map((p) => ({ x: p.x, y: p.y, z: p.z })),
              worldLandmarks: result.worldLandmarks?.[i]?.map((p) => ({ x: p.x, y: p.y, z: p.z })),
            };
          });

          setHands(detectedHands);
          setLatencyMs(Math.round(detectMs * 10) / 10);

          const { snapshot, events } = controllerRef.current.process(detectedHands, settingsRef.current, now);
          setGesture(snapshot);

          // Dispatch FX + logs + OS companion bridge events
          const fxEnabled = settingsRef.current.soundEffects;
          if (events.leftClick) {
            if (fxEnabled && pageRef.current === 'mouse') guitarEngine.playFx('click');
            if (pageRef.current === 'mouse') pushMouseLog('Left Click (Index-Thumb Pinch)', 'left');
            sendToCompanion({ type: 'click', button: 'left' });
          }
          if (events.rightClick) {
            if (fxEnabled && pageRef.current === 'mouse') guitarEngine.playFx('rightClick');
            if (pageRef.current === 'mouse') pushMouseLog('Right Click (Middle-Thumb Pinch)', 'right');
            sendToCompanion({ type: 'click', button: 'right' });
          }
          if (events.doubleClick) {
            if (fxEnabled && pageRef.current === 'mouse') guitarEngine.playFx('doubleClick');
            if (pageRef.current === 'mouse') pushMouseLog('Double Click', 'double');
            sendToCompanion({ type: 'doubleClick' });
          }
          if (events.dragStart) {
            if (pageRef.current === 'mouse') pushMouseLog('Drag Started', 'drag');
            sendToCompanion({ type: 'dragStart' });
          }
          if (events.dragEnd) {
            if (pageRef.current === 'mouse') pushMouseLog('Drag Released', 'drag');
            sendToCompanion({ type: 'dragEnd' });
          }
          if (events.pauseTriggered) {
            if (fxEnabled) guitarEngine.playFx('pause');
            pushMouseLog('Paused by Fist Gesture', 'pause');
          }
          if (events.resumeTriggered) {
            if (fxEnabled) guitarEngine.playFx('resume');
            pushMouseLog('Resumed by Open Palm', 'resume');
          }

          if (pageRef.current === 'mouse' && !snapshot.isPaused && detectedHands.length > 0) {
            sendToCompanion({ type: 'move', x: snapshot.cursor.x, y: snapshot.cursor.y });
            if (Math.abs(snapshot.scrollDelta) > 1.5) {
              sendToCompanion({ type: 'scroll', dy: -snapshot.scrollDelta });
            }
          }

          frameCounterRef.current.count += 1;
          const elapsed = now - frameCounterRef.current.lastTs;
          if (elapsed >= 500) {
            setFps(Math.round((frameCounterRef.current.count * 1000) / elapsed));
            frameCounterRef.current = { count: 0, lastTs: now };
          }
        }
      }

      rafRef.current = requestAnimationFrame(loop);
    };

    rafRef.current = requestAnimationFrame(loop);
  }, [pushMouseLog, sendToCompanion]);

  const startTracking = useCallback(async () => {
    setCameraError(null);
    guitarEngine.ensureContext();

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraPermission('error');
      setCameraError('Webcam API is unavailable in this browser. Open via localhost or HTTPS.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          facingMode: 'user',
        },
        audio: false,
      });

      streamRef.current = stream;
      setCameraPermission('granted');

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }

      await ensureModel();
      setIsTracking(true);
      startLoop();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to start webcam or hand tracking model.';
      if (message.toLowerCase().includes('permission') || message.toLowerCase().includes('denied')) {
        setCameraPermission('denied');
        setCameraError('Camera permission denied. Please allow webcam access in your browser settings.');
      } else {
        setCameraPermission('error');
        setCameraError(message);
      }
      stopTracking();
    }
  }, [ensureModel, startLoop, stopTracking]);

  // Attach active stream if videoRef mounts after page switch
  useEffect(() => {
    if (isTracking && videoRef.current && streamRef.current && videoRef.current.srcObject !== streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  });

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === '1') setPage('dashboard');
      else if (e.key === '2') setPage('guitar');
      else if (e.key === '3') setPage('mouse');
      else if (e.key === '4') setPage('settings');
      else if (e.key === '5') setPage('tutorial');
      else if (e.key.toLowerCase() === 'm') toggleMute();
      else if (e.code === 'Space') {
        e.preventDefault();
        if (isTracking) stopTracking();
        else startTracking();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isTracking, setPage, startTracking, stopTracking, toggleMute]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopTracking();
      landmarkerRef.current?.close();
    };
  }, [stopTracking]);

  return (
    <StudioContext.Provider
      value={{
        page,
        setPage,
        settings,
        updateSettings,
        resetSettings,
        isTracking,
        isLoadingModel,
        modelReady,
        cameraPermission,
        cameraError,
        startTracking,
        stopTracking,
        videoRef,
        hands,
        gesture,
        fps,
        latencyMs,
        isMuted,
        toggleMute,
        mouseLogs,
        clearMouseLogs,
        companionConnected,
        toggleMousePause,
        activeChord,
        setActiveChord,
      }}
    >
      {children}
      {/* Persistent hidden video element so tracking stays alive across all page tabs */}
      <video ref={videoRef} playsInline muted className="hidden" />
    </StudioContext.Provider>
  );
};

export function useStudio(): StudioContextValue {
  const ctx = useContext(StudioContext);
  if (!ctx) throw new Error('useStudio must be used inside StudioProvider');
  return ctx;
}
