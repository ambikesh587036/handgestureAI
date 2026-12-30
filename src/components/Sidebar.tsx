import React from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  BookOpen,
  Guitar,
  LayoutDashboard,
  MousePointer2,
  Power,
  ShieldCheck,
  Sliders,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { StudioPage } from '../types/gesture';

const NAV_ITEMS: Array<{ id: StudioPage; label: string; short: string; key: string; icon: React.FC<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Home Dashboard', short: 'Dashboard', key: '1', icon: LayoutDashboard },
  { id: 'guitar', label: 'Virtual Guitar Studio', short: 'Guitar', key: '2', icon: Guitar },
  { id: 'mouse', label: 'AI Virtual Mouse', short: 'Mouse', key: '3', icon: MousePointer2 },
  { id: 'settings', label: 'Gesture Settings', short: 'Settings', key: '4', icon: Sliders },
  { id: 'tutorial', label: 'Tutorial & Practice', short: 'Tutorial', key: '5', icon: BookOpen },
];

export const Sidebar: React.FC = () => {
  const { page, setPage, isTracking, startTracking, stopTracking, isLoadingModel, isMuted, toggleMute, fps, hands } =
    useStudio();

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-68 shrink-0 flex-col border-r border-white/10 bg-[#070814]/85 backdrop-blur-xl px-4 py-5">
        {/* Brand */}
        <div className="mb-7 flex items-center gap-3 px-2">
          <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 via-blue-500 to-cyan-400 shadow-[0_0_24px_rgba(168,85,247,0.45)]">
            <Activity className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="font-display text-lg font-bold tracking-wider text-white">
              GESTURE<span className="text-cyan-400">X</span>
            </div>
            <div className="font-mono text-[10px] uppercase tracking-[0.18em] text-slate-400">
              AI Hand Studio
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = page === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setPage(item.id)}
                className={`group relative flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  active ? 'text-white' : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.04]'
                }`}
              >
                {active && (
                  <motion.div
                    layoutId="sidebarActivePill"
                    transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                    className="absolute inset-0 rounded-xl border border-cyan-400/35 bg-gradient-to-r from-purple-600/25 via-blue-600/20 to-cyan-500/20 shadow-[0_0_22px_-6px_rgba(6,182,212,0.5)]"
                  />
                )}
                <span className="relative z-10 flex items-center gap-3">
                  <Icon className={`h-4 w-4 ${active ? 'text-cyan-300' : 'text-slate-400 group-hover:text-slate-200'}`} />
                  {item.label}
                </span>
                <span
                  className={`relative z-10 rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                    active
                      ? 'border-cyan-400/30 bg-cyan-500/10 text-cyan-200'
                      : 'border-white/10 bg-white/[0.03] text-slate-500'
                  }`}
                >
                  {item.key}
                </span>
              </button>
            );
          })}
        </nav>

        {/* Bottom controls */}
        <div className="space-y-3 border-t border-white/10 pt-4">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Engine Status</span>
              <span className={`font-mono text-[11px] font-semibold ${isTracking ? 'text-cyan-400' : 'text-slate-500'}`}>
                {isTracking ? 'ACTIVE' : 'STANDBY'}
              </span>
            </div>
            <div className="mt-2 flex items-center justify-between font-mono text-[11px] text-slate-300">
              <span>{hands.length} Hand{hands.length === 1 ? '' : 's'}</span>
              <span>{isTracking ? `${fps} FPS` : '-- FPS'}</span>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={isTracking ? stopTracking : startTracking}
              disabled={isLoadingModel}
              className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                isTracking
                  ? 'border border-rose-500/35 bg-rose-500/15 text-rose-200 hover:bg-rose-500/25'
                  : 'bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-500 text-white shadow-[0_0_20px_rgba(59,130,246,0.35)] hover:brightness-110'
              }`}
            >
              <Power className="h-3.5 w-3.5" />
              {isLoadingModel ? 'Loading...' : isTracking ? 'Stop Tracking' : 'Start Tracking'}
            </button>
            <button
              onClick={toggleMute}
              title="Toggle Mute (M)"
              className="flex cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] px-3 text-slate-300 transition hover:bg-white/[0.08]"
            >
              {isMuted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-cyan-300" />}
            </button>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-500">
            <ShieldCheck className="h-3 w-3 text-emerald-400" />
            100% On-Device Privacy Processing
          </div>
        </div>
      </aside>

      {/* Mobile Bottom Nav */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex items-center justify-around border-t border-white/10 bg-[#070814]/95 px-2 py-2 backdrop-blur-xl lg:hidden">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = page === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setPage(item.id)}
              className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[10px] font-medium transition ${
                active ? 'text-cyan-300 bg-cyan-500/10' : 'text-slate-400'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.short}
            </button>
          );
        })}
      </nav>
    </>
  );
};
