import React from 'react';
import { RotateCcw, Sliders, ShieldCheck, Wifi } from 'lucide-react';
import { useStudio } from '../context/StudioContext';

export const SettingsPage: React.FC = () => {
  const { settings, updateSettings, resetSettings, hands, gesture, companionConnected } = useStudio();

  const ToggleRow: React.FC<{
    label: string;
    desc: string;
    checked: boolean;
    onChange: (v: boolean) => void;
  }> = ({ label, desc, checked, onChange }) => (
    <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3">
      <div>
        <div className="text-xs font-semibold text-white">{label}</div>
        <div className="text-[11px] text-slate-400">{desc}</div>
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition ${
          checked ? 'bg-gradient-to-r from-purple-500 to-cyan-400' : 'bg-slate-700'
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
            checked ? 'left-[22px]' : 'left-0.5'
          }`}
        />
      </button>
    </div>
  );

  const SliderRow: React.FC<{
    label: string;
    valueLabel: string;
    desc: string;
    min: number;
    max: number;
    step: number;
    value: number;
    onChange: (v: number) => void;
  }> = ({ label, valueLabel, desc, min, max, step, value, onChange }) => (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-xs font-semibold text-white">{label}</span>
        <span className="font-mono text-xs font-semibold text-cyan-300">{valueLabel}</span>
      </div>
      <p className="mb-3 text-[11px] text-slate-400">{desc}</p>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="neon-slider w-full"
      />
    </div>
  );

  return (
    <div className="space-y-6 pb-20 lg:pb-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-cyan-300">
            <Sliders className="h-4 w-4" />
            Calibration & Preferences
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-white md:text-3xl">Gesture Settings</h1>
        </div>
        <button
          onClick={resetSettings}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-slate-200 transition hover:bg-white/[0.08]"
        >
          <RotateCcw className="h-3.5 w-3.5" /> Reset Defaults
        </button>
      </div>

      {/* Live Pinch Calibration Helper */}
      <div className="glass-panel-glow rounded-3xl p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-white">Live Pinch Calibration Meter</h2>
            <p className="text-xs text-slate-400">
              Pinch your thumb and index finger together to compare your natural distance against the threshold.
            </p>
          </div>
          <span className="font-mono text-xs text-cyan-300">
            Current: {hands.length ? gesture.pinchIndexDist.toFixed(3) : '--'} · Threshold: {settings.pinchThreshold.toFixed(3)}
          </span>
        </div>

        <div className="relative h-3 overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full rounded-full bg-gradient-to-r from-cyan-400 via-blue-500 to-purple-500 transition-all duration-75"
            style={{ width: `${hands.length ? Math.min(100, (gesture.pinchIndexDist / 0.16) * 100) : 0}%` }}
          />
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_#fff]"
            style={{ left: `${Math.min(100, (settings.pinchThreshold / 0.16) * 100)}%` }}
          />
        </div>
      </div>

      {/* Sliders Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SliderRow
          label="Pinch Sensitivity Threshold"
          valueLabel={settings.pinchThreshold.toFixed(3)}
          desc="Lower values require a tighter pinch; higher values trigger clicks more easily."
          min={0.025}
          max={0.085}
          step={0.002}
          value={settings.pinchThreshold}
          onChange={(v) => updateSettings({ pinchThreshold: v })}
        />
        <SliderRow
          label="Cursor Gain / Sensitivity"
          valueLabel={`${settings.sensitivity.toFixed(2)}x`}
          desc="Controls how far the cursor travels for a given hand movement."
          min={0.8}
          max={2.6}
          step={0.05}
          value={settings.sensitivity}
          onChange={(v) => updateSettings({ sensitivity: v })}
        />
        <SliderRow
          label="Cursor Smoothing (Jitter Reduction)"
          valueLabel={settings.smoothing.toFixed(2)}
          desc="Lower values feel steadier and smoother; higher values react faster."
          min={0.08}
          max={0.65}
          step={0.02}
          value={settings.smoothing}
          onChange={(v) => updateSettings({ smoothing: v })}
        />
        <SliderRow
          label="Two-Finger Scroll Speed"
          valueLabel={`${settings.scrollSpeed.toFixed(1)}x`}
          desc="Adjusts vertical scrolling velocity when raising index & middle fingers."
          min={0.5}
          max={3.0}
          step={0.1}
          value={settings.scrollSpeed}
          onChange={(v) => updateSettings({ scrollSpeed: v })}
        />
        <SliderRow
          label="Fist Hold Duration to Pause"
          valueLabel={`${settings.fistHoldSeconds.toFixed(1)}s`}
          desc="How long to hold a closed fist before pausing cursor control."
          min={0.8}
          max={3.5}
          step={0.1}
          value={settings.fistHoldSeconds}
          onChange={(v) => updateSettings({ fistHoldSeconds: v })}
        />
        <SliderRow
          label="Double-Click Window"
          valueLabel={`${settings.doubleClickWindowMs} ms`}
          desc="Maximum interval between two quick pinches to register a double click."
          min={220}
          max={650}
          step={20}
          value={settings.doubleClickWindowMs}
          onChange={(v) => updateSettings({ doubleClickWindowMs: v })}
        />
      </div>

      {/* Toggles */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <ToggleRow
          label="Mirror Webcam Feed"
          desc="Flip video horizontally for natural mirror-style control."
          checked={settings.mirrorCamera}
          onChange={(v) => updateSettings({ mirrorCamera: v })}
        />
        <ToggleRow
          label="Show Hand Skeleton"
          desc="Render glowing MediaPipe bone connections over the camera."
          checked={settings.showSkeleton}
          onChange={(v) => updateSettings({ showSkeleton: v })}
        />
        <ToggleRow
          label="Show 21 Landmark Dots"
          desc="Highlight every fingertip and joint coordinate."
          checked={settings.showLandmarks}
          onChange={(v) => updateSettings({ showLandmarks: v })}
        />
        <ToggleRow
          label="UI Gesture Sound Effects"
          desc="Play subtle futuristic feedback tones on clicks, pause & mode switches."
          checked={settings.soundEffects}
          onChange={(v) => updateSettings({ soundEffects: v })}
        />
      </div>

      {/* Companion Bridge URL */}
      <div className="glass-panel rounded-3xl p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-white">
            <Wifi className="h-4 w-4 text-purple-400" />
            OS Mouse Companion WebSocket
          </div>
          <span
            className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] ${
              companionConnected ? 'bg-emerald-500/20 text-emerald-300' : 'bg-white/10 text-slate-400'
            }`}
          >
            {companionConnected ? 'CONNECTED' : 'DISCONNECTED'}
          </span>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={settings.companionUrl}
            onChange={(e) => updateSettings({ companionUrl: e.target.value })}
            className="flex-1 rounded-xl border border-white/10 bg-black/40 px-3.5 py-2 font-mono text-xs text-cyan-200 outline-none focus:border-cyan-400/60"
            placeholder="ws://127.0.0.1:8765"
          />
          <button
            onClick={() => updateSettings({ enableCompanionBridge: !settings.enableCompanionBridge })}
            className={`cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold transition ${
              settings.enableCompanionBridge
                ? 'border border-rose-500/35 bg-rose-500/15 text-rose-200'
                : 'bg-gradient-to-r from-purple-600 to-cyan-500 text-white'
            }`}
          >
            {settings.enableCompanionBridge ? 'Disconnect' : 'Connect Bridge'}
          </button>
        </div>
        <div className="mt-3 flex items-center gap-2 text-[11px] text-emerald-300/90">
          <ShieldCheck className="h-3.5 w-3.5" />
          All camera frames stay on your device; only abstract cursor coordinates are sent locally when the bridge is enabled.
        </div>
      </div>
    </div>
  );
};
