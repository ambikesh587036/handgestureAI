import { CalibrationSettings, GestureSnapshot, GestureType, NormalizedPoint, TrackedHand } from '../types/gesture';

export interface FingerStates {
  thumb: boolean;
  index: boolean;
  middle: boolean;
  ring: boolean;
  pinky: boolean;
  extendedCount: number;
}

export function distance2D(a: NormalizedPoint, b: NormalizedPoint): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

/**
 * Determines which fingers are extended using wrist-relative radial ratios.
 */
export function getFingerStates(landmarks: NormalizedPoint[]): FingerStates {
  const wrist = landmarks[0];

  const isExtended = (tipIdx: number, pipIdx: number, margin = 1.07) => {
    const tipDist = distance2D(wrist, landmarks[tipIdx]);
    const pipDist = distance2D(wrist, landmarks[pipIdx]);
    return tipDist > pipDist * margin;
  };

  // Thumb uses distance to pinky MCP (17) vs thumb IP (3)
  const thumbExtended =
    distance2D(landmarks[4], landmarks[17]) > distance2D(landmarks[3], landmarks[17]) * 1.12;
  const index = isExtended(8, 6);
  const middle = isExtended(12, 10);
  const ring = isExtended(16, 14);
  const pinky = isExtended(20, 18);

  const extendedCount =
    (thumbExtended ? 1 : 0) + (index ? 1 : 0) + (middle ? 1 : 0) + (ring ? 1 : 0) + (pinky ? 1 : 0);

  return { thumb: thumbExtended, index, middle, ring, pinky, extendedCount };
}

export function isFist(states: FingerStates): boolean {
  return !states.index && !states.middle && !states.ring && !states.pinky;
}

export function isOpenPalm(states: FingerStates): boolean {
  return states.index && states.middle && states.ring && states.pinky && states.extendedCount >= 4;
}

export function isScrollGesture(states: FingerStates): boolean {
  return states.index && states.middle && !states.ring && !states.pinky;
}

export const GESTURE_LABELS: Record<GestureType, string> = {
  IDLE: 'Waiting for Hand',
  MOVE: 'Cursor Move',
  LEFT_CLICK: 'Left Click',
  RIGHT_CLICK: 'Right Click',
  DOUBLE_CLICK: 'Double Click',
  DRAG: 'Drag & Drop',
  SCROLL: 'Vertical Scroll',
  PAUSE_FIST: 'Control Paused (Fist)',
  RESUME_PALM: 'Control Resumed (Open Palm)',
  OPEN_PALM: 'Open Palm',
  FIST: 'Closed Fist',
  VICTORY: 'Two-Finger Scroll / Peace',
  POINT: 'Index Point',
  PINCH: 'Index-Thumb Pinch',
};

/**
 * Stateful gesture recognizer for smooth low-latency cursor control,
 * pinch clicks, double clicks, drag-and-drop, scrolling, and fist pause/resume.
 */
export class GestureController {
  private smoothX = 0.5;
  private smoothY = 0.5;
  private initializedCursor = false;

  private isPaused = false;
  private fistStartMs: number | null = null;

  private indexPinching = false;
  private indexPinchStartMs = 0;
  private lastIndexClickMs = 0;
  private isDragging = false;

  private middlePinching = false;
  private lastRightClickMs = 0;

  private lastScrollY: number | null = null;

  public reset(): void {
    this.initializedCursor = false;
    this.fistStartMs = null;
    this.indexPinching = false;
    this.middlePinching = false;
    this.isDragging = false;
    this.lastScrollY = null;
  }

  public setPaused(paused: boolean): void {
    this.isPaused = paused;
    if (paused) {
      this.isDragging = false;
      this.indexPinching = false;
    }
  }

  public process(
    hands: TrackedHand[],
    settings: CalibrationSettings,
    nowMs: number
  ): {
    snapshot: GestureSnapshot;
    events: {
      leftClick: boolean;
      rightClick: boolean;
      doubleClick: boolean;
      dragStart: boolean;
      dragEnd: boolean;
      pauseTriggered: boolean;
      resumeTriggered: boolean;
    };
  } {
    const events = {
      leftClick: false,
      rightClick: false,
      doubleClick: false,
      dragStart: false,
      dragEnd: false,
      pauseTriggered: false,
      resumeTriggered: false,
    };

    if (!hands.length) {
      this.fistStartMs = null;
      this.lastScrollY = null;
      if (this.isDragging) {
        this.isDragging = false;
        events.dragEnd = true;
      }
      return {
        snapshot: {
          type: 'IDLE',
          label: GESTURE_LABELS.IDLE,
          confidence: 0,
          hand: null,
          pinchIndexDist: 1,
          pinchMiddleDist: 1,
          cursor: { x: this.smoothX, y: this.smoothY },
          scrollDelta: 0,
          isPaused: this.isPaused,
          isDragging: false,
          fistHoldProgress: 0,
          timestamp: nowMs,
        },
        events,
      };
    }

    // Prefer right hand for cursor control if both are present
    const hand = hands.find((h) => h.handedness === 'Right') ?? hands[0];
    const lm = hand.landmarks;
    const states = getFingerStates(lm);

    const pinchIndexDist = distance2D(lm[4], lm[8]);
    const pinchMiddleDist = distance2D(lm[4], lm[12]);

    // Pause / Resume logic
    let fistHoldProgress = 0;
    if (isFist(states)) {
      if (this.fistStartMs === null) this.fistStartMs = nowMs;
      const elapsed = (nowMs - this.fistStartMs) / 1000;
      fistHoldProgress = Math.min(1, elapsed / settings.fistHoldSeconds);
      if (!this.isPaused && elapsed >= settings.fistHoldSeconds) {
        this.isPaused = true;
        this.isDragging = false;
        events.pauseTriggered = true;
      }
    } else {
      this.fistStartMs = null;
      if (this.isPaused && isOpenPalm(states)) {
        this.isPaused = false;
        events.resumeTriggered = true;
      }
    }

    // Map index tip into normalized viewport space with mirror + sensitivity scaling
    const rawX = settings.mirrorCamera ? 1 - lm[8].x : lm[8].x;
    const rawY = lm[8].y;
    const sensX = Math.max(0, Math.min(1, 0.5 + (rawX - 0.5) * settings.sensitivity));
    const sensY = Math.max(0, Math.min(1, 0.5 + (rawY - 0.5) * settings.sensitivity));

    // Adaptive smoothing: slightly snappier for fast moves, calmer when still
    if (!this.initializedCursor) {
      this.smoothX = sensX;
      this.smoothY = sensY;
      this.initializedCursor = true;
    } else if (!this.isPaused) {
      const moveDist = Math.hypot(sensX - this.smoothX, sensY - this.smoothY);
      const alpha = Math.min(0.85, Math.max(0.06, settings.smoothing + moveDist * 0.55));
      this.smoothX += (sensX - this.smoothX) * alpha;
      this.smoothY += (sensY - this.smoothY) * alpha;
    }

    let type: GestureType = isOpenPalm(states)
      ? 'OPEN_PALM'
      : isFist(states)
        ? 'FIST'
        : isScrollGesture(states)
          ? 'SCROLL'
          : states.index
            ? 'MOVE'
            : 'IDLE';

    let scrollDelta = 0;

    if (this.isPaused) {
      type = 'PAUSE_FIST';
    } else if (events.resumeTriggered) {
      type = 'RESUME_PALM';
    } else {
      // Two-finger vertical scroll
      if (isScrollGesture(states) && pinchIndexDist > settings.pinchThreshold * 1.3) {
        const midY = (lm[8].y + lm[12].y) / 2;
        if (this.lastScrollY !== null) {
          const dy = midY - this.lastScrollY;
          if (Math.abs(dy) > 0.0025) {
            scrollDelta = dy * 1100 * settings.scrollSpeed;
          }
        }
        this.lastScrollY = midY;
        type = 'SCROLL';
      } else {
        this.lastScrollY = null;
      }

      // Index-thumb pinch: Left Click / Double Click / Drag & Drop
      const isNowIndexPinch = pinchIndexDist < settings.pinchThreshold;
      if (isNowIndexPinch && !this.indexPinching) {
        this.indexPinching = true;
        this.indexPinchStartMs = nowMs;
      } else if (isNowIndexPinch && this.indexPinching) {
        const holdMs = nowMs - this.indexPinchStartMs;
        if (holdMs > 260 && !this.isDragging) {
          this.isDragging = true;
          events.dragStart = true;
        }
        type = this.isDragging ? 'DRAG' : 'LEFT_CLICK';
      } else if (!isNowIndexPinch && this.indexPinching) {
        const holdMs = nowMs - this.indexPinchStartMs;
        this.indexPinching = false;
        if (this.isDragging) {
          this.isDragging = false;
          events.dragEnd = true;
          type = 'DRAG';
        } else if (holdMs <= 340) {
          if (nowMs - this.lastIndexClickMs <= settings.doubleClickWindowMs) {
            events.doubleClick = true;
            type = 'DOUBLE_CLICK';
            this.lastIndexClickMs = 0;
          } else {
            events.leftClick = true;
            type = 'LEFT_CLICK';
            this.lastIndexClickMs = nowMs;
          }
        }
      }

      // Middle-thumb pinch: Right Click
      const isNowMiddlePinch =
        pinchMiddleDist < settings.pinchThreshold * 1.08 && !this.indexPinching && !isScrollGesture(states);
      if (isNowMiddlePinch && !this.middlePinching && nowMs - this.lastRightClickMs > 450) {
        this.middlePinching = true;
        this.lastRightClickMs = nowMs;
        events.rightClick = true;
        type = 'RIGHT_CLICK';
      } else if (!isNowMiddlePinch) {
        this.middlePinching = false;
      }
    }

    return {
      snapshot: {
        type,
        label: GESTURE_LABELS[type],
        confidence: Math.min(0.99, Math.max(0.55, hand.score)),
        hand: hand.handedness,
        pinchIndexDist,
        pinchMiddleDist,
        cursor: { x: this.smoothX, y: this.smoothY },
        scrollDelta,
        isPaused: this.isPaused,
        isDragging: this.isDragging,
        fistHoldProgress,
        timestamp: nowMs,
      },
      events,
    };
  }
}
