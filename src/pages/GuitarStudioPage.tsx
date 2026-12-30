import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Guitar,
  Music,
  Play,
  Sliders,
  Sparkles,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import {
  freqToNoteName,
  getStringFrequency,
  GUITAR_CHORDS,
  GUITAR_STRINGS,
  GuitarChordName,
  GuitarEvent,
} from '../types/gesture';
import { guitarEngine } from '../audio/guitarEngine';
import { HandCameraFeed } from '../components/HandCameraFeed';

const CHORD_LIST: GuitarChordName[] = ['OPEN', 'C', 'G', 'D', 'Am', 'Em'];
const PRACTICE_PROGRESSION: GuitarChordName[] = ['Em', 'G', 'D', 'C', 'Am'];

export const GuitarStudioPage: React.FC = () => {
  const {
    hands,
    settings,
    updateSettings,
    isTracking,
    isMuted,
    toggleMute,
    activeChord,
    setActiveChord,
  } = useStudio();

  const [guitarTab, setGuitarTab] = useState<'play' | 'tuner' | 'practice'>('play');
  const [vibratingStrings, setVibratingStrings] = useState<Record<number, number>>({});
  const [history, setHistory] = useState<GuitarEvent[]>([]);
  const [lastNote, setLastNote] = useState<string>('--');
  const [tunerActiveString, setTunerActiveString] = useState<number | null>(null);
  const [practiceStep, setPracticeStep] = useState(0);
  const [practiceHits, setPracticeHits] = useState(0);

  const prevTipYRef = useRef<Record<string, number>>({});
  const lastPluckRef = useRef<Record<number, number>>({});
  const eventIdRef = useRef(1);

  const triggerString = useCallback(
    (stringIndex: number, velocity = 0.85) => {
      const now = performance.now();
      if (now - (lastPluckRef.current[stringIndex] ?? 0) < 95) return;
      lastPluckRef.current[stringIndex] = now;

      const freq = getStringFrequency(stringIndex, activeChord);
      if (freq === null) return; // muted string in chord

      guitarEngine.pluckString(freq, velocity, stringIndex);
      const noteName = freqToNoteName(freq);
      setLastNote(noteName);

      setVibratingStrings((prev) => ({ ...prev, [stringIndex]: now }));
      setTimeout(() => {
        setVibratingStrings((prev) => {
          if (prev[stringIndex] !== now) return prev;
          const next = { ...prev };
          delete next[stringIndex];
          return next;
        });
      }, 380);

      setHistory((prev) =>
        [
          {
            id: eventIdRef.current++,
            stringIndex,
            note: noteName,
            chord: activeChord,
            velocity,
            freq,
            timestamp: now,
          },
          ...prev,
        ].slice(0, 10)
      );

      if (guitarTab === 'practice') {
        const target = PRACTICE_PROGRESSION[practiceStep];
        if (activeChord === target) {
          setPracticeHits((h) => {
            const next = h + 1;
            if (next >= 3) {
              setPracticeStep((s) => (s + 1) % PRACTICE_PROGRESSION.length);
              return 0;
            }
            return next;
          });
        }
      }
    },
    [activeChord, guitarTab, practiceStep]
  );

  const strumChord = useCallback(
    (direction: 'down' | 'up' = 'down') => {
      const indices = direction === 'down' ? [0, 1, 2, 3, 4, 5] : [5, 4, 3, 2, 1, 0];
      indices.forEach((strIdx, i) => {
        setTimeout(() => {
          triggerString(strIdx, 0.72 + Math.random() * 0.2);
        }, i * 38);
      });
    },
    [triggerString]
  );

  // Hand-gesture string crossing detection using webcam landmarks
  useEffect(() => {
    if (!isTracking || hands.length === 0) return;

    // Pick index tip (8) and middle tip (12) for strumming across horizontal string zone (y: 0.22..0.78)
    const strummingHand = hands.find((h) => h.handedness === 'Right') ?? hands[0];
    const tips = [
      { id: `${strummingHand.handedness}-8`, y: strummingHand.landmarks[8].y },
      { id: `${strummingHand.handedness}-12`, y: strummingHand.landmarks[12].y },
    ];

    const topY = 0.22;
    const bottomY = 0.78;
    const step = (bottomY - topY) / 5;

    tips.forEach((tip) => {
      const prevY = prevTipYRef.current[tip.id];
      prevTipYRef.current[tip.id] = tip.y;
      if (prevY === undefined) return;
      const velocity = Math.min(1, Math.max(0.35, Math.abs(tip.y - prevY) * 26));
      if (Math.abs(tip.y - prevY) < 0.004) return;

      for (let i = 0; i < 6; i++) {
        const stringY = topY + i * step;
        const crossed = (prevY < stringY && tip.y >= stringY) || (prevY > stringY && tip.y <= stringY);
        if (crossed) {
          triggerString(i, velocity);
        }
      }
    });
  }, [hands, isTracking, triggerString]);

  // Draw glowing string overlay lines on the webcam feed so user can aim their strumming hand
  const drawGuitarOverlay = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      const topY = height * 0.22;
      const bottomY = height * 0.78;
      const step = (bottomY - topY) / 5;

      GUITAR_STRINGS.forEach((s, idx) => {
        const y = topY + idx * step;
        const active = Boolean(vibratingStrings[idx]);
        const muted = GUITAR_CHORDS[activeChord].frets[idx] === -1;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(width * 0.06, y);
        ctx.lineTo(width * 0.94, y);
        ctx.strokeStyle = muted ? 'rgba(100,116,139,0.28)' : active ? '#ffffff' : s.color;
        ctx.lineWidth = active ? s.thickness + 1.5 : s.thickness * 0.55;
        ctx.globalAlpha = muted ? 0.35 : active ? 1 : 0.65;
        if (active) {
          ctx.shadowColor = s.color;
          ctx.shadowBlur = 16;
        }
        ctx.stroke();

        ctx.fillStyle = muted ? 'rgba(148,163,184,0.5)' : '#e2e8f0';
        ctx.font = '600 11px JetBrains Mono, monospace';
        ctx.fillText(s.label, width * 0.025, y + 4);
        ctx.restore();
      });
    },
    [vibratingStrings, activeChord]
  );

  const playTunerString = (idx: number) => {
    setTunerActiveString(idx);
    const s = GUITAR_STRINGS[idx];
    guitarEngine.playTunerTone(s.baseFreq, 2.2);
    setLastNote(s.label);
    setTimeout(() => setTunerActiveString((curr) => (curr === idx ? null : curr)), 2100);
  };

  const chordDef = GUITAR_CHORDS[activeChord];

  return (
    <div className="space-y-6 pb-20 lg:pb-6">
      {/* Header */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-purple-300">
            <Guitar className="h-4 w-4" />
            Web Audio Karplus-Strong Acoustic Synthesizer
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-white md:text-3xl">
            Virtual Guitar Studio
          </h1>
        </div>

        {/* Sub-mode pills */}
        <div className="flex flex-wrap items-center gap-2">
          {([
            { id: 'play', label: 'Play Studio', icon: Music },
            { id: 'tuner', label: 'Guitar Tuner', icon: Waves },
            { id: 'practice', label: 'Practice Mode', icon: Sparkles },
          ] as const).map((tab) => {
            const Icon = tab.icon;
            const active = guitarTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setGuitarTab(tab.id)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                  active
                    ? 'border border-purple-400/40 bg-purple-500/20 text-white shadow-[0_0_20px_-6px_rgba(168,85,247,0.6)]'
                    : 'border border-white/10 bg-white/[0.03] text-slate-400 hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Top Grid: Webcam String Tracker + Real-Time Note/Chord & Volume */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="glass-panel-glow rounded-3xl p-4 xl:col-span-8">
          <div className="mb-2.5 flex items-center justify-between px-1">
            <span className="text-xs font-medium text-slate-300">
              Move your index or middle finger up/down across the laser strings to pluck
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => strumChord('down')}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-gradient-to-r from-purple-600 to-cyan-500 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:brightness-110"
              >
                <Play className="h-3 w-3" /> Strum {activeChord}
              </button>
            </div>
          </div>
          <HandCameraFeed onCanvasOverlay={drawGuitarOverlay} />
        </div>

        {/* Live Readout Panel */}
        <div className="glass-panel flex flex-col justify-between gap-4 rounded-3xl p-5 xl:col-span-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl border border-purple-400/25 bg-purple-500/10 p-4 text-center">
              <div className="text-[10px] uppercase tracking-wider text-purple-200">Active Chord</div>
              <div className="mt-1 font-display text-3xl font-bold text-white">{activeChord}</div>
              <div className="mt-0.5 text-[10px] text-purple-200/80">{chordDef.label}</div>
            </div>
            <div className="rounded-2xl border border-cyan-400/25 bg-cyan-500/10 p-4 text-center">
              <div className="text-[10px] uppercase tracking-wider text-cyan-200">Last Note</div>
              <div className="mt-1 font-display text-3xl font-bold text-white">{lastNote}</div>
              <div className="mt-0.5 text-[10px] text-cyan-200/80">Standard 440Hz</div>
            </div>
          </div>

          {/* Volume Control */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="mb-2 flex items-center justify-between text-xs">
              <span className="flex items-center gap-2 font-medium text-slate-200">
                <Sliders className="h-3.5 w-3.5 text-cyan-400" />
                Master Volume
              </span>
              <button
                onClick={toggleMute}
                className="inline-flex cursor-pointer items-center gap-1 font-mono text-[11px] text-cyan-300"
              >
                {isMuted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5" />}
                {isMuted ? 'MUTED' : `${Math.round(settings.masterVolume * 100)}%`}
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={settings.masterVolume}
              onChange={(e) => updateSettings({ masterVolume: parseFloat(e.target.value) })}
              className="neon-slider w-full"
            />
          </div>

          {/* Recent Plucks */}
          <div>
            <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Recent Notes
            </div>
            <div className="flex flex-wrap gap-1.5">
              {history.length === 0 ? (
                <span className="text-xs text-slate-500">Pluck a string or click Strum to begin...</span>
              ) : (
                history.map((ev) => (
                  <span
                    key={ev.id}
                    className="rounded-lg border border-cyan-400/20 bg-cyan-500/10 px-2.5 py-1 font-mono text-[11px] text-cyan-200"
                  >
                    {ev.note}
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Mode Content */}
      {guitarTab === 'play' && (
        <>
          {/* Chord Selector */}
          <div className="glass-panel rounded-3xl p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-sm font-semibold text-white">Select Chord Voicing</h2>
              <span className="text-xs text-slate-400">{chordDef.description}</span>
            </div>
            <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-6">
              {CHORD_LIST.map((name) => {
                const active = activeChord === name;
                return (
                  <button
                    key={name}
                    onClick={() => {
                      setActiveChord(name);
                      setTimeout(() => {
                        [0, 1, 2, 3, 4, 5].forEach((idx, i) => {
                          setTimeout(() => {
                            const f = getStringFrequency(idx, name);
                            if (f !== null) guitarEngine.pluckString(f, 0.72, idx);
                          }, i * 32);
                        });
                      }, 15);
                    }}
                    className={`cursor-pointer rounded-2xl border px-3 py-3 text-center transition ${
                      active
                        ? 'border-cyan-400/60 bg-gradient-to-br from-purple-600/30 to-cyan-500/25 text-white shadow-[0_0_24px_-6px_rgba(6,182,212,0.55)]'
                        : 'border-white/10 bg-white/[0.03] text-slate-300 hover:border-white/25 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="font-display text-lg font-bold">{name}</div>
                    <div className="text-[10px] text-slate-400">{GUITAR_CHORDS[name].label}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Realistic Interactive Acoustic Guitar Deck */}
          <div className="glass-panel-glow relative overflow-hidden rounded-3xl border border-amber-400/15 bg-gradient-to-r from-[#120d0b] via-[#1c1310] to-[#0e0b16] p-5 md:p-7">
            {/* Sound Hole Accent */}
            <div className="pointer-events-none absolute right-[12%] top-1/2 hidden h-56 w-56 -translate-y-1/2 rounded-full border-[10px] border-amber-500/25 bg-[radial-gradient(circle,rgba(0,0,0,0.95)_52%,rgba(120,53,15,0.22)_100%)] shadow-[0_0_60px_rgba(168,85,247,0.25)] md:block">
              <div className="absolute inset-3 rounded-full border border-cyan-400/25" />
            </div>

            <div className="relative z-10 flex items-center justify-between mb-4">
              <div className="text-xs font-medium text-amber-200/90">
                Interactive 6-String Acoustic Fretboard · Click or Strum Across Strings
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => strumChord('down')}
                  className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-white hover:bg-white/10"
                >
                  Down Strum
                </button>
                <button
                  onClick={() => strumChord('up')}
                  className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-white hover:bg-white/10"
                >
                  Up Strum
                </button>
              </div>
            </div>

            {/* Fretboard + 6 Strings */}
            <div className="relative rounded-2xl border border-amber-200/10 bg-black/35 px-4 py-5 backdrop-blur-sm">
              {/* Vertical Fret Bars */}
              <div className="pointer-events-none absolute inset-y-3 left-14 right-8 grid grid-cols-5">
                {[1, 2, 3, 4, 5].map((fret) => (
                  <div key={fret} className="relative border-r border-amber-200/15">
                    <span className="absolute -bottom-3 right-1 font-mono text-[9px] text-amber-200/35">
                      {fret}
                    </span>
                  </div>
                ))}
              </div>

              <div className="relative space-y-5">
                {GUITAR_STRINGS.map((str) => {
                  const fret = chordDef.frets[str.index];
                  const isMutedStr = fret === -1;
                  const isVibrating = Boolean(vibratingStrings[str.index]);
                  const freq = getStringFrequency(str.index, activeChord);
                  const noteName = freq ? freqToNoteName(freq) : 'X';

                  return (
                    <div
                      key={str.label}
                      onMouseEnter={(e) => {
                        if (e.buttons === 1 && !isMutedStr) triggerString(str.index, 0.78);
                      }}
                      onClick={() => !isMutedStr && triggerString(str.index, 0.9)}
                      className={`group relative flex cursor-pointer items-center gap-3 py-1 ${
                        isMutedStr ? 'opacity-40' : ''
                      }`}
                    >
                      <div className="w-10 shrink-0 text-right font-mono text-[11px] font-semibold text-slate-300">
                        {str.label}
                      </div>

                      <div className="relative flex-1">
                        <div
                          className={`w-full rounded-full transition-all ${isVibrating ? 'animate-string-vibrate' : ''}`}
                          style={{
                            height: `${str.thickness}px`,
                            background: isMutedStr
                              ? '#475569'
                              : isVibrating
                                ? '#ffffff'
                                : `linear-gradient(90deg, ${str.color}, #e2e8f0, ${str.color})`,
                            boxShadow: isVibrating ? `0 0 18px ${str.color}` : `0 0 6px ${str.color}55`,
                          }}
                        />

                        {/* Active Fret Marker */}
                        {!isMutedStr && fret > 0 && (
                          <div
                            className="absolute top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full border border-white/60 bg-gradient-to-br from-purple-500 to-cyan-400 font-mono text-[10px] font-bold text-white shadow-[0_0_14px_rgba(6,182,212,0.8)]"
                            style={{ left: `${(fret - 0.5) * 18}%` }}
                          >
                            {fret}
                          </div>
                        )}
                      </div>

                      <div className="w-12 shrink-0 text-center">
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[10px] font-semibold ${
                            isMutedStr
                              ? 'bg-slate-800 text-slate-500'
                              : isVibrating
                                ? 'bg-cyan-400 text-slate-950'
                                : 'bg-white/10 text-cyan-200'
                          }`}
                        >
                          {noteName}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </>
      )}

      {guitarTab === 'tuner' && (
        <div className="glass-panel rounded-3xl p-6">
          <h2 className="font-display text-lg font-bold text-white">Standard Tuning Reference (E-A-D-G-B-E)</h2>
          <p className="mt-1 text-xs text-slate-400">
            Click any string below to hear a pure reference pitch for tuning your physical guitar.
          </p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {GUITAR_STRINGS.map((str) => {
              const active = tunerActiveString === str.index;
              return (
                <button
                  key={str.label}
                  onClick={() => playTunerString(str.index)}
                  className={`cursor-pointer rounded-2xl border p-4 text-center transition ${
                    active
                      ? 'border-cyan-400 bg-cyan-500/20 shadow-[0_0_24px_rgba(6,182,212,0.4)]'
                      : 'border-white/10 bg-white/[0.03] hover:border-purple-400/40'
                  }`}
                >
                  <div className="font-mono text-[11px] text-slate-400">String {str.stringNumber}</div>
                  <div className="mt-1 font-display text-3xl font-bold text-white">{str.label}</div>
                  <div className="mt-1 font-mono text-xs text-cyan-300">{str.baseFreq.toFixed(2)} Hz</div>
                  <div className="mt-3 text-[10px] text-slate-400">{active ? 'Playing tone...' : 'Click to play'}</div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {guitarTab === 'practice' && (
        <div className="glass-panel rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-lg font-bold text-white">Chord Progression Practice</h2>
              <p className="mt-1 text-xs text-slate-400">
                Select the highlighted target chord and strum 3 times to advance automatically through the progression.
              </p>
            </div>
            <div className="rounded-xl border border-cyan-400/30 bg-cyan-500/10 px-4 py-2 text-center">
              <div className="text-[10px] uppercase tracking-wider text-cyan-200">Target Chord</div>
              <div className="font-display text-2xl font-bold text-white">{PRACTICE_PROGRESSION[practiceStep]}</div>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            {PRACTICE_PROGRESSION.map((chord, idx) => {
              const isTarget = idx === practiceStep;
              return (
                <motion.button
                  key={chord}
                  whileTap={{ scale: 0.96 }}
                  onClick={() => {
                    setActiveChord(chord);
                    strumChord('down');
                  }}
                  className={`flex-1 min-w-[90px] cursor-pointer rounded-2xl border p-4 text-center transition ${
                    isTarget
                      ? 'border-cyan-400 bg-gradient-to-br from-purple-600/30 to-cyan-500/30 text-white shadow-[0_0_24px_rgba(6,182,212,0.45)]'
                      : 'border-white/10 bg-white/[0.03] text-slate-300'
                  }`}
                >
                  <div className="font-display text-2xl font-bold">{chord}</div>
                  <div className="mt-1 font-mono text-[10px] text-slate-400">
                    {isTarget ? `${practiceHits} / 3 strums` : GUITAR_CHORDS[chord].label}
                  </div>
                </motion.button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
