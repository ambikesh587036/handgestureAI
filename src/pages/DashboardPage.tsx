import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowUpRight,
  Camera,
  Cpu,
  Gauge,
  Guitar,
  Hand,
  MousePointer2,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { HandCameraFeed } from '../components/HandCameraFeed';

export const DashboardPage: React.FC = () => {
  const { setPage, isTracking, startTracking, stopTracking, isLoadingModel, hands, gesture, fps, latencyMs } =
    useStudio();

  const stats = [
    {
      label: 'Tracking Speed',
      value: isTracking ? `${fps} FPS` : '--',
      sub: isTracking ? 'Real-time loop' : 'Start camera',
      icon: Gauge,
      accent: 'text-cyan-400',
    },
    {
      label: 'AI Latency',
      value: isTracking ? `${latencyMs} ms` : '--',
      sub: 'MediaPipe Landmarker',
      icon: Zap,
      accent: 'text-purple-400',
    },
    {
      label: 'Detected Hands',
      value: `${hands.length} / 2`,
      sub: hands.length ? hands.map((h) => h.handedness).join(' & ') : 'No hands in frame',
      icon: Hand,
      accent: 'text-blue-400',
    },
    {
      label: 'Gesture Confidence',
      value: hands.length ? `${Math.round(gesture.confidence * 100)}%` : '--',
      sub: gesture.label,
      icon: Cpu,
      accent: 'text-emerald-400',
    },
  ];

  return (
    <div className="space-y-6 pb-20 lg:pb-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-purple-400/30 bg-purple-500/10 px-3 py-1 text-[11px] font-medium text-purple-200">
            <Sparkles className="h-3.5 w-3.5 text-cyan-300" />
            Next-Gen Touchless Human-Computer Interface
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-white md:text-4xl">
            GESTURE<span className="bg-gradient-to-r from-purple-400 via-blue-400 to-cyan-300 bg-clip-text text-transparent">X</span>{' '}
            Command Center
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-400">
            Control your cursor and play a synthesized acoustic guitar in real time using only hand landmarks from your webcam.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300">
            <ShieldCheck className="h-4 w-4" />
            Privacy-First Local AI
          </div>
          <button
            onClick={isTracking ? stopTracking : startTracking}
            disabled={isLoadingModel}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              isTracking
                ? 'border border-rose-500/40 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                : 'bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-500 text-white shadow-[0_0_24px_rgba(6,182,212,0.35)] hover:brightness-110'
            }`}
          >
            <Camera className="h-4 w-4" />
            {isLoadingModel ? 'Loading AI...' : isTracking ? 'Stop Camera' : 'Enable Webcam'}
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              className="glass-panel rounded-2xl p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-400">{stat.label}</span>
                <Icon className={`h-4 w-4 ${stat.accent}`} />
              </div>
              <div className="mt-2 font-display text-2xl font-bold text-white">{stat.value}</div>
              <div className="mt-0.5 truncate text-[11px] text-slate-400">{stat.sub}</div>
            </motion.div>
          );
        })}
      </div>

      {/* Main Split: Live Camera + Active Modes */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Live Preview */}
        <div className="glass-panel-glow neon-border rounded-3xl p-4 xl:col-span-7">
          <div className="mb-3 flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-cyan-400" />
              <h2 className="font-display text-sm font-semibold text-white">Live Hand Skeleton Feed</h2>
            </div>
            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10px] text-slate-300">
              21 Landmarks · Dual-Hand Ready
            </span>
          </div>
          <HandCameraFeed />

          {/* Quick Telemetry Strip */}
          <div className="mt-3 grid grid-cols-3 gap-2">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">Index-Thumb Dist</div>
              <div className="font-mono text-xs font-semibold text-cyan-300">
                {hands.length ? gesture.pinchIndexDist.toFixed(3) : '--'}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">Middle-Thumb Dist</div>
              <div className="font-mono text-xs font-semibold text-purple-300">
                {hands.length ? gesture.pinchMiddleDist.toFixed(3) : '--'}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">Active Gesture</div>
              <div className="truncate text-xs font-semibold text-white">{gesture.label}</div>
            </div>
          </div>
        </div>

        {/* Mode Launch Cards */}
        <div className="flex flex-col gap-4 xl:col-span-5">
          <button
            onClick={() => setPage('guitar')}
            className="group glass-panel relative flex flex-1 cursor-pointer flex-col justify-between overflow-hidden rounded-3xl p-5 text-left transition hover:border-purple-400/50 hover:shadow-[0_0_32px_-8px_rgba(168,85,247,0.45)]"
          >
            <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-purple-600/20 blur-2xl transition group-hover:bg-purple-500/35" />
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-purple-400/30 bg-purple-500/15 text-purple-300">
                  <Guitar className="h-5 w-5" />
                </div>
                <ArrowUpRight className="h-5 w-5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-purple-300" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-white">Virtual Guitar Studio</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Strum and pluck 6 realistic acoustic strings (E-A-D-G-B-E) with Web Audio Karplus-Strong synthesis, chords (C, G, D, Am, Em), tuner, and practice mode.
              </p>
            </div>
            <div className="relative z-10 mt-4 flex flex-wrap gap-1.5">
              {['6 Strings', 'Web Audio API', 'Chord Mode', 'Tuner'].map((tag) => (
                <span key={tag} className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-purple-200">
                  {tag}
                </span>
              ))}
            </div>
          </button>

          <button
            onClick={() => setPage('mouse')}
            className="group glass-panel relative flex flex-1 cursor-pointer flex-col justify-between overflow-hidden rounded-3xl p-5 text-left transition hover:border-cyan-400/50 hover:shadow-[0_0_32px_-8px_rgba(6,182,212,0.45)]"
          >
            <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-cyan-500/20 blur-2xl transition group-hover:bg-cyan-400/35" />
            <div className="relative z-10">
              <div className="flex items-center justify-between">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-400/30 bg-cyan-500/15 text-cyan-300">
                  <MousePointer2 className="h-5 w-5" />
                </div>
                <ArrowUpRight className="h-5 w-5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-cyan-300" />
              </div>
              <h3 className="mt-4 font-display text-lg font-bold text-white">AI Virtual Mouse</h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">
                Smooth stabilized cursor movement, left/right/double click, drag-and-drop, two-finger scroll, fist pause, and optional Python OS-level companion bridge.
              </p>
            </div>
            <div className="relative z-10 mt-4 flex flex-wrap gap-1.5">
              {['Pinch Click', 'Drag & Drop', '2-Finger Scroll', 'OS Bridge'].map((tag) => (
                <span key={tag} className="rounded-lg border border-white/10 bg-white/[0.04] px-2 py-0.5 font-mono text-[10px] text-cyan-200">
                  {tag}
                </span>
              ))}
            </div>
          </button>
        </div>
      </div>

      {/* Shortcuts Hint */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3 text-xs text-slate-400">
        <span>Keyboard Shortcuts</span>
        <div className="flex flex-wrap items-center gap-3 font-mono text-[11px]">
          <span><kbd className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-slate-200">1-5</kbd> Switch Pages</span>
          <span><kbd className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-slate-200">Space</kbd> Start/Stop Camera</span>
          <span><kbd className="rounded border border-white/15 bg-white/5 px-1.5 py-0.5 text-slate-200">M</kbd> Mute Audio</span>
        </div>
      </div>
    </div>
  );
};
