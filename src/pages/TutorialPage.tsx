import React from 'react';
import { BookOpen, CheckCircle2, Guitar, Hand, Keyboard, MousePointer2 } from 'lucide-react';
import { useStudio } from '../context/StudioContext';

const MOUSE_GUIDE = [
  { gesture: 'Move Index Finger', action: 'Move Cursor', desc: 'Point your index finger naturally in front of the webcam to steer.' },
  { gesture: 'Pinch Thumb + Index', action: 'Left Click', desc: 'Quick pinch and release to trigger a left click.' },
  { gesture: 'Pinch Thumb + Middle', action: 'Right Click', desc: 'Pinch your middle finger and thumb together for a context click.' },
  { gesture: 'Two Quick Pinches', action: 'Double Click', desc: 'Perform two rapid index-thumb pinches within the configured window.' },
  { gesture: 'Hold Pinch & Move', action: 'Drag & Drop', desc: 'Keep thumb and index pinched while moving your hand to drag items.' },
  { gesture: 'Index + Middle Extended', action: 'Vertical Scroll', desc: 'Raise two fingers and glide up or down to scroll content.' },
  { gesture: 'Closed Fist (Hold)', action: 'Pause Control', desc: 'Hold a fist for ~1.6 seconds to safely lock cursor tracking.' },
  { gesture: 'Open Palm', action: 'Resume Control', desc: 'Show all fingers open to immediately re-enable mouse control.' },
];

const GUITAR_GUIDE = [
  { title: 'Cross Laser Strings', desc: 'In Virtual Guitar Studio, wave your index or middle finger vertically across the glowing string lines on the webcam feed to pluck notes.' },
  { title: 'Switch Chords', desc: 'Click any chord card (OPEN, C, G, D, Am, Em) to re-voice all 6 strings with authentic fret positions and instant audio preview.' },
  { title: 'Full Strum Controls', desc: 'Use Down Strum / Up Strum buttons or drag with the mouse held down across the interactive fretboard strings.' },
  { title: 'Guitar Tuner Mode', desc: 'Switch to the Tuner tab to hear pure reference tones for standard E2, A2, D3, G3, B3, E4 tuning.' },
];

export const TutorialPage: React.FC = () => {
  const { gesture, setPage } = useStudio();

  return (
    <div className="space-y-6 pb-20 lg:pb-6">
      <div>
        <div className="flex items-center gap-2 text-xs font-medium text-purple-300">
          <BookOpen className="h-4 w-4" />
          Interactive Guide & Practice Reference
        </div>
        <h1 className="mt-1 font-display text-2xl font-bold text-white md:text-3xl">
          Tutorial & Practice Hub
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Master every hand gesture and keyboard shortcut for smooth zero-touch control.
        </p>
      </div>

      {/* Live Gesture Feedback Banner */}
      <div className="glass-panel-glow flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-400/35 bg-cyan-500/15 text-cyan-300">
            <Hand className="h-5 w-5" />
          </div>
          <div>
            <div className="text-[11px] uppercase tracking-wider text-slate-400">Live Detected Gesture</div>
            <div className="font-display text-xl font-bold text-white">{gesture.label}</div>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setPage('mouse')}
            className="cursor-pointer rounded-xl border border-cyan-400/30 bg-cyan-500/15 px-4 py-2 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25"
          >
            Practice Mouse
          </button>
          <button
            onClick={() => setPage('guitar')}
            className="cursor-pointer rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white hover:brightness-110"
          >
            Practice Guitar
          </button>
        </div>
      </div>

      {/* Mouse Gesture Cards */}
      <div>
        <div className="mb-3 flex items-center gap-2 font-display text-base font-bold text-white">
          <MousePointer2 className="h-4 w-4 text-cyan-400" />
          Virtual Mouse Gestures
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {MOUSE_GUIDE.map((item) => (
            <div key={item.action} className="glass-panel rounded-2xl p-4">
              <div className="flex items-center justify-between">
                <span className="rounded-md bg-cyan-500/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-cyan-300">
                  {item.action}
                </span>
                <CheckCircle2 className="h-3.5 w-3.5 text-slate-600" />
              </div>
              <div className="mt-2.5 text-sm font-semibold text-white">{item.gesture}</div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Guitar Guide */}
      <div>
        <div className="mb-3 flex items-center gap-2 font-display text-base font-bold text-white">
          <Guitar className="h-4 w-4 text-purple-400" />
          Virtual Guitar Techniques
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {GUITAR_GUIDE.map((item) => (
            <div key={item.title} className="glass-panel rounded-2xl p-4">
              <div className="text-sm font-semibold text-white">{item.title}</div>
              <p className="mt-1 text-xs leading-relaxed text-slate-400">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Shortcuts */}
      <div className="glass-panel rounded-3xl p-5">
        <div className="mb-3 flex items-center gap-2 font-display text-sm font-bold text-white">
          <Keyboard className="h-4 w-4 text-blue-400" />
          Keyboard Shortcuts
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 font-mono text-xs">
          {[
            { k: '1', v: 'Home Dashboard' },
            { k: '2', v: 'Guitar Studio' },
            { k: '3', v: 'Virtual Mouse' },
            { k: '4 / 5', v: 'Settings / Tutorial' },
            { k: 'Space', v: 'Start / Stop Camera' },
            { k: 'M', v: 'Mute / Unmute Audio' },
          ].map((s) => (
            <div key={s.k} className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2">
              <kbd className="rounded border border-white/20 bg-white/10 px-1.5 py-0.5 text-[10px] text-cyan-200">{s.k}</kbd>
              <span className="text-[11px] text-slate-300">{s.v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
