import React, { useEffect, useRef } from 'react';
import { Camera, CameraOff, Hand, Loader2, ShieldCheck } from 'lucide-react';
import { useStudio } from '../context/StudioContext';
import { HAND_CONNECTIONS } from '../types/gesture';

interface HandCameraFeedProps {
  compact?: boolean;
  showOverlayStats?: boolean;
  onCanvasOverlay?: (ctx: CanvasRenderingContext2D, width: number, height: number) => void;
  className?: string;
}

export const HandCameraFeed: React.FC<HandCameraFeedProps> = ({
  compact = false,
  showOverlayStats = true,
  onCanvasOverlay,
  className = '',
}) => {
  const {
    videoRef,
    hands,
    settings,
    isTracking,
    isLoadingModel,
    cameraError,
    startTracking,
    stopTracking,
    gesture,
    fps,
  } = useStudio();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let raf = 0;

    const render = () => {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (canvas) {
        const rect = canvas.getBoundingClientRect();
        const width = Math.max(320, Math.round(rect.width));
        const height = Math.max(180, Math.round(rect.height));
        if (canvas.width !== width || canvas.height !== height) {
          canvas.width = width;
          canvas.height = height;
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, width, height);

          if (video && isTracking && video.readyState >= 2) {
            ctx.save();
            // Cover-fit webcam frame cleanly inside canvas
            const videoRatio = video.videoWidth / video.videoHeight || 16 / 9;
            const canvasRatio = width / height;
            let drawW = width;
            let drawH = height;
            let offsetX = 0;
            let offsetY = 0;
            if (videoRatio > canvasRatio) {
              drawW = height * videoRatio;
              offsetX = (width - drawW) / 2;
            } else {
              drawH = width / videoRatio;
              offsetY = (height - drawH) / 2;
            }

            if (settings.mirrorCamera) {
              ctx.translate(width, 0);
              ctx.scale(-1, 1);
            }
            ctx.drawImage(video, offsetX, offsetY, drawW, drawH);
            ctx.restore();

            // Subtle futuristic vignette
            const vignette = ctx.createRadialGradient(
              width / 2,
              height / 2,
              Math.min(width, height) * 0.35,
              width / 2,
              height / 2,
              Math.max(width, height) * 0.72
            );
            vignette.addColorStop(0, 'rgba(5, 5, 10, 0)');
            vignette.addColorStop(1, 'rgba(5, 5, 12, 0.55)');
            ctx.fillStyle = vignette;
            ctx.fillRect(0, 0, width, height);

            // Draw skeleton and 21 landmarks
            hands.forEach((hand) => {
              const color = hand.handedness === 'Right' ? '#06b6d4' : '#a855f7';
              const project = (pt: { x: number; y: number }) => {
                const vx = offsetX + pt.x * drawW;
                const vy = offsetY + pt.y * drawH;
                return {
                  x: settings.mirrorCamera ? width - vx : vx,
                  y: vy,
                };
              };

              if (settings.showSkeleton) {
                ctx.save();
                ctx.strokeStyle = color;
                ctx.lineWidth = compact ? 2 : 2.6;
                ctx.shadowColor = color;
                ctx.shadowBlur = 10;
                ctx.beginPath();
                HAND_CONNECTIONS.forEach(([a, b]) => {
                  const pa = project(hand.landmarks[a]);
                  const pb = project(hand.landmarks[b]);
                  ctx.moveTo(pa.x, pa.y);
                  ctx.lineTo(pb.x, pb.y);
                });
                ctx.stroke();
                ctx.restore();
              }

              if (settings.showLandmarks) {
                hand.landmarks.forEach((lm, idx) => {
                  const p = project(lm);
                  const isTip = idx === 4 || idx === 8 || idx === 12 || idx === 16 || idx === 20;
                  ctx.save();
                  ctx.beginPath();
                  ctx.arc(p.x, p.y, isTip ? (compact ? 4.5 : 5.8) : compact ? 2.6 : 3.2, 0, Math.PI * 2);
                  ctx.fillStyle = isTip ? '#f8fafc' : color;
                  ctx.shadowColor = color;
                  ctx.shadowBlur = isTip ? 14 : 6;
                  ctx.fill();
                  if (isTip) {
                    ctx.lineWidth = 2;
                    ctx.strokeStyle = color;
                    ctx.stroke();
                  }
                  ctx.restore();
                });
              }
            });
          }

          if (onCanvasOverlay) {
            onCanvasOverlay(ctx, width, height);
          }
        }
      }

      raf = requestAnimationFrame(render);
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, [videoRef, hands, isTracking, settings.mirrorCamera, settings.showSkeleton, settings.showLandmarks, compact, onCanvasOverlay]);

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-slate-700/60 bg-[#070914] ${
        compact ? 'aspect-video' : 'aspect-video min-h-[260px]'
      } ${className}`}
    >
      <canvas ref={canvasRef} className="h-full w-full block" />

      {/* Top HUD Bar */}
      {showOverlayStats && (
        <div className="pointer-events-none absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 rounded-full border border-white/10 bg-slate-950/70 px-3 py-1 backdrop-blur-md">
            <span
              className={`h-2 w-2 rounded-full ${
                isTracking ? 'bg-cyan-400 shadow-[0_0_8px_#22d3ee]' : 'bg-slate-500'
              }`}
            />
            <span className="font-mono text-[11px] font-medium tracking-wide text-slate-200">
              {isTracking ? `LIVE · ${fps} FPS` : 'CAMERA STANDBY'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-950/55 px-2.5 py-1 text-[10px] font-medium text-emerald-300 backdrop-blur-md">
            <ShieldCheck className="h-3.5 w-3.5" />
            Local Processing
          </div>
        </div>
      )}

      {/* Bottom Gesture Status */}
      {isTracking && showOverlayStats && (
        <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 rounded-xl border border-cyan-400/25 bg-slate-950/75 px-3 py-1.5 backdrop-blur-md">
            <Hand className="h-3.5 w-3.5 text-cyan-400" />
            <span className="text-xs font-medium text-white">{gesture.label}</span>
            {gesture.hand && (
              <span className="rounded bg-purple-500/20 px-1.5 py-0.5 font-mono text-[10px] text-purple-200">
                {gesture.hand}
              </span>
            )}
          </div>

          <div className="rounded-xl border border-white/10 bg-slate-950/75 px-2.5 py-1.5 font-mono text-[11px] text-slate-300 backdrop-blur-md">
            {hands.length > 0 ? `${Math.round(gesture.confidence * 100)}% conf` : '0 hands'}
          </div>
        </div>
      )}

      {/* Empty / Permission overlay */}
      {!isTracking && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-b from-slate-950/85 via-[#090b1a]/90 to-slate-950/95 p-6 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-purple-400/30 bg-purple-500/10 text-purple-300 shadow-[0_0_30px_rgba(168,85,247,0.25)]">
            {isLoadingModel ? <Loader2 className="h-7 w-7 animate-spin" /> : <Camera className="h-7 w-7" />}
          </div>
          <div className="max-w-xs space-y-1">
            <p className="font-display text-sm font-semibold text-white">
              {isLoadingModel ? 'Loading MediaPipe Hand Landmarker...' : 'Enable Webcam Hand Tracking'}
            </p>
            <p className="text-xs text-slate-400">
              {cameraError
                ? cameraError
                : 'Frames are analyzed 100% locally in your browser with zero uploads.'}
            </p>
          </div>
          <button
            onClick={startTracking}
            disabled={isLoadingModel}
            className="mt-1 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-purple-600 via-blue-600 to-cyan-500 px-4 py-2 text-xs font-semibold text-white shadow-[0_0_24px_rgba(6,182,212,0.35)] transition hover:brightness-110 disabled:opacity-60"
          >
            {isLoadingModel ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Initializing AI...
              </>
            ) : (
              <>
                <Camera className="h-3.5 w-3.5" />
                Allow Camera & Start Tracking
              </>
            )}
          </button>
        </div>
      )}

      {/* Subtle stop button when tracking */}
      {isTracking && (
        <button
          onClick={stopTracking}
          title="Stop Camera Tracking (Space)"
          className="absolute bottom-3 right-3 hidden items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-950/70 px-2 py-1 text-[10px] font-medium text-rose-200 hover:bg-rose-900/80"
        >
          <CameraOff className="h-3 w-3" />
          Stop
        </button>
      )}
    </div>
  );
};
