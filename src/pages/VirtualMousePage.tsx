import React, { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  MousePointer2,
  PauseCircle,
  PlayCircle,
  Terminal,
  Trash2,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { HandCameraFeed } from '../components/HandCameraFeed';

export const VirtualMousePage: React.FC = () => {
  const {
    gesture,
    mouseLogs,
    clearMouseLogs,
    settings,
    updateSettings,
    companionConnected,
    toggleMousePause,
    hands,
    isTracking,
  } = useStudio();

  const [clickedCount, setClickedCount] = useState(0);
  const [orbPos, setOrbPos] = useState({ x: 35, y: 45 });
  const scrollBoxRef = useRef<HTMLDivElement | null>(null);

  // Move draggable orb inside playground when dragging
  useEffect(() => {
    if (gesture.isDragging && !gesture.isPaused) {
      setOrbPos({
        x: Math.max(10, Math.min(90, gesture.cursor.x * 100)),
        y: Math.max(15, Math.min(85, gesture.cursor.y * 100)),
      });
    }
  }, [gesture.isDragging, gesture.isPaused, gesture.cursor.x, gesture.cursor.y]);

  // Apply two-finger scroll gesture to playground scroll panel
  useEffect(() => {
    if (Math.abs(gesture.scrollDelta) > 1 && scrollBoxRef.current) {
      scrollBoxRef.current.scrollTop += gesture.scrollDelta;
    }
  }, [gesture.scrollDelta]);

  // Count click actions
  const lastLogIdRef = useRef<number>(0);
  useEffect(() => {
    const latest = mouseLogs[0];
    if (latest && latest.id !== lastLogIdRef.current) {
      lastLogIdRef.current = latest.id;
      if (latest.kind === 'left' || latest.kind === 'double') {
        setClickedCount((c) => c + 1);
      }
    }
  }, [mouseLogs]);

  return (
    <div className="space-y-6 pb-20 lg:pb-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-cyan-300">
            <MousePointer2 className="h-4 w-4" />
            Real-Time Air Cursor & OS Bridge
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-white md:text-3xl">
            AI Virtual Mouse Control
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={toggleMousePause}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              gesture.isPaused
                ? 'border-amber-400/40 bg-amber-500/15 text-amber-200'
                : 'border-cyan-400/35 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20'
            }`}
          >
            {gesture.isPaused ? <PlayCircle className="h-4 w-4" /> : <PauseCircle className="h-4 w-4" />}
            {gesture.isPaused ? 'Resume Control' : 'Pause Control'}
          </button>

          <div
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium ${
              companionConnected
                ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-300'
                : 'border-white/10 bg-white/[0.04] text-slate-400'
            }`}
          >
            {companionConnected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {companionConnected ? 'OS Bridge Connected' : 'Browser Mode'}
          </div>
        </div>
      </div>

      {/* Main Split */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Interactive Air Cursor Sandbox */}
        <div className="glass-panel-glow relative rounded-3xl p-4 xl:col-span-7">
          <div className="mb-3 flex items-center justify-between px-1">
            <span className="text-xs font-medium text-slate-300">
              Interactive Air-Cursor Arena
            </span>
            <span className="font-mono text-[11px] text-cyan-300">
              X: {Math.round(gesture.cursor.x * 100)}% · Y: {Math.round(gesture.cursor.y * 100)}%
            </span>
          </div>

          <div className="grid-bg relative h-[320px] overflow-hidden rounded-2xl border border-cyan-400/20 bg-[#060915]">
            {/* Fist Hold Pause Progress Bar */}
            {gesture.fistHoldProgress > 0 && !gesture.isPaused && (
              <div className="absolute top-3 left-3 right-3 z-20 rounded-xl border border-amber-400/35 bg-slate-950/85 p-2 backdrop-blur-md">
                <div className="mb-1 flex justify-between text-[10px] font-medium text-amber-200">
                  <span>Hold fist to pause cursor...</span>
                  <span>{Math.round(gesture.fistHoldProgress * 100)}%</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full bg-gradient-to-r from-amber-400 to-orange-500 transition-all"
                    style={{ width: `${gesture.fistHoldProgress * 100}%` }}
                  />
                </div>
              </div>
            )}

            {/* Paused Overlay */}
            {gesture.isPaused && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-slate-950/75 backdrop-blur-sm">
                <PauseCircle className="h-10 w-10 text-amber-400" />
                <p className="mt-2 font-display text-sm font-bold text-white">Cursor Control Paused</p>
                <p className="text-xs text-slate-400">Show an open palm to resume</p>
              </div>
            )}

            {/* Draggable Target Orb */}
            <div
              className={`absolute -translate-x-1/2 -translate-y-1/2 flex h-16 w-16 items-center justify-center rounded-2xl border transition-shadow ${
                gesture.isDragging
                  ? 'border-cyan-300 bg-gradient-to-br from-purple-500 to-cyan-400 shadow-[0_0_32px_rgba(6,182,212,0.85)]'
                  : 'border-purple-400/40 bg-purple-500/20 shadow-[0_0_20px_rgba(168,85,247,0.3)]'
              }`}
              style={{ left: `${orbPos.x}%`, top: `${orbPos.y}%` }}
            >
              <span className="font-mono text-[9px] font-bold uppercase text-white text-center leading-tight">
                {gesture.isDragging ? 'Dragging' : 'Hold &\nDrag'}
              </span>
            </div>

            {/* Click Counter Target */}
            <div className="absolute bottom-4 right-4 rounded-xl border border-white/10 bg-slate-950/80 px-3 py-2 text-right backdrop-blur-md">
              <div className="text-[10px] text-slate-400">Pinch Clicks</div>
              <div className="font-display text-xl font-bold text-cyan-300">{clickedCount}</div>
            </div>

            {/* Scrollable Panel driven by 2-finger gesture */}
            <div
              ref={scrollBoxRef}
              className="absolute bottom-4 left-4 h-36 w-48 overflow-y-auto rounded-xl border border-white/10 bg-slate-950/80 p-3 text-[11px] backdrop-blur-md"
            >
              <div className="mb-2 font-mono text-[10px] font-semibold uppercase text-purple-300">
                2-Finger Scroll Zone
              </div>
              {Array.from({ length: 14 }).map((_, i) => (
                <div key={i} className="mb-1.5 rounded-lg border border-white/5 bg-white/[0.03] px-2 py-1 text-slate-300">
                  Feed Item #{i + 1}
                </div>
              ))}
            </div>

            {/* Floating Air Cursor */}
            {isTracking && hands.length > 0 && (
              <div
                className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2 transition-transform duration-75"
                style={{ left: `${gesture.cursor.x * 100}%`, top: `${gesture.cursor.y * 100}%` }}
              >
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-full border-2 ${
                    gesture.isDragging
                      ? 'scale-110 border-purple-300 bg-purple-500/40 shadow-[0_0_24px_#a855f7]'
                      : gesture.type === 'LEFT_CLICK' || gesture.type === 'DOUBLE_CLICK'
                        ? 'scale-90 border-white bg-cyan-400/50 shadow-[0_0_24px_#22d3ee]'
                        : 'border-cyan-300 bg-cyan-400/20 shadow-[0_0_18px_#06b6d4]'
                  }`}
                >
                  <div className="h-2 w-2 rounded-full bg-white" />
                </div>
              </div>
            )}
          </div>

          {/* Gesture Cheat Strip */}
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { g: 'Index Finger', a: 'Move Cursor' },
              { g: 'Index + Thumb', a: 'Left / 2x Click' },
              { g: 'Middle + Thumb', a: 'Right Click' },
              { g: '2 Fingers / Fist', a: 'Scroll / Pause' },
            ].map((item) => (
              <div key={item.g} className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
                <div className="text-[10px] text-slate-400">{item.g}</div>
                <div className="text-xs font-semibold text-white">{item.a}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Camera + Event Log */}
        <div className="flex flex-col gap-4 xl:col-span-5">
          <div className="glass-panel rounded-3xl p-4">
            <HandCameraFeed compact />
          </div>

          <div className="glass-panel flex-1 rounded-3xl p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-display text-sm font-semibold text-white">Action Event Log</span>
              <button
                onClick={clearMouseLogs}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-slate-400 hover:text-slate-200"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear
              </button>
            </div>
            <div className="max-h-40 space-y-1.5 overflow-y-auto pr-1">
              {mouseLogs.length === 0 ? (
                <div className="py-6 text-center text-xs text-slate-500">
                  Perform pinch, scroll, or fist gestures to see live events.
                </div>
              ) : (
                mouseLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.03] px-3 py-1.5 text-xs"
                  >
                    <span className="flex items-center gap-2 text-slate-200">
                      <CheckCircle2 className="h-3.5 w-3.5 text-cyan-400" />
                      {log.label}
                    </span>
                    <span className="font-mono text-[10px] text-slate-500">{log.timestamp}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* OS-Level Cursor Companion Info */}
      <div className="glass-panel rounded-3xl border border-purple-400/20 p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Terminal className="h-4 w-4 text-purple-400" />
              System-Wide OS Cursor Control (Python Companion Bridge)
            </div>
            <p className="max-w-3xl text-xs text-slate-400">
              Web browsers sandbox OS mouse APIs for security. Run the included Python companion script in{' '}
              <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px] text-cyan-200">
                companion/mouse_bridge.py
              </code>{' '}
              and toggle the bridge below to control your actual Windows/macOS/Linux cursor system-wide.
            </p>
          </div>

          <button
            onClick={() => updateSettings({ enableCompanionBridge: !settings.enableCompanionBridge })}
            className={`shrink-0 cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition ${
              settings.enableCompanionBridge
                ? 'border border-emerald-400/40 bg-emerald-500/20 text-emerald-200'
                : 'bg-gradient-to-r from-purple-600 to-cyan-500 text-white hover:brightness-110'
            }`}
          >
            {settings.enableCompanionBridge ? 'Disable OS Bridge' : 'Connect OS Bridge'}
          </button>
        </div>

        <div className="mt-4 rounded-xl border border-white/10 bg-black/45 p-3 font-mono text-[11px] text-cyan-200">
          pip install websockets pyautogui &nbsp;&amp;&nbsp; python companion/mouse_bridge.py
        </div>
      </div>
    </div>
  );
};
