'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  RotateCcw,
} from 'lucide-react';
import type { ControlScheme } from '@/game/types';
import { input } from '@/game/input';
import type { StringKey } from '@/i18n/strings';
import { haptics } from '@/utils/haptics';

type Strings = Record<StringKey, string>;

function resetTouchInput() {
  input.left = false;
  input.right = false;
  input.up = false;
  input.down = false;
  input.flip = false;
}

export function MobileControls({
  scheme,
  t,
  visible,
  railOffset = false,
  compactLandscape = false,
}: {
  scheme: ControlScheme;
  t: Strings;
  visible: boolean;
  railOffset?: boolean;
  compactLandscape?: boolean;
}) {
  useEffect(() => {
    if (!visible) resetTouchInput();
    return () => resetTouchInput();
  }, [visible, scheme]);

  if (!visible) return null;
  if (scheme === 'swipe') {
    return <SwipeControls t={t} compactLandscape={compactLandscape} />;
  }
  if (scheme === 'dpad') {
    return (
      <UnifiedJoystick
        t={t}
        railOffset={railOffset}
        compactLandscape={compactLandscape}
      />
    );
  }
  return (
    <SplitControls
      t={t}
      railOffset={railOffset}
      compactLandscape={compactLandscape}
    />
  );
}

function FlipButton({ t, compact = false }: { t: Strings; compact?: boolean }) {
  const releaseTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (releaseTimer.current) window.clearTimeout(releaseTimer.current);
    };
  }, []);

  return (
    <button
      className={`pointer-events-auto flex flex-col items-center justify-center gap-0.5 rounded-full border border-amber-300/45 bg-[#1a1206]/80 text-amber-200 shadow-[0_6px_0_rgba(0,0,0,0.35),0_0_24px_rgba(255,209,102,0.16)] backdrop-blur transition hover:brightness-110 active:translate-y-0.5 active:scale-95 ${
        compact
          ? 'h-12 w-12 min-h-[48px] min-w-[48px]'
          : 'h-[clamp(3.6rem,11vw,4.5rem)] w-[clamp(3.6rem,11vw,4.5rem)] min-h-[48px] min-w-[48px]'
      }`}
      onPointerDown={(event) => {
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.setPointerCapture(event.pointerId);
        input.flip = true;
        haptics.medium();
        if (releaseTimer.current) window.clearTimeout(releaseTimer.current);
        releaseTimer.current = window.setTimeout(() => {
          input.flip = false;
        }, 140);
      }}
      onContextMenu={(event) => event.preventDefault()}
      aria-label={t.flipHint}
    >
      <RotateCcw size={compact ? 17 : 19} />
      <span className="text-[7px] font-black uppercase tracking-wider leading-none">
        {compact ? '⇄' : t.flipHint}
      </span>
    </button>
  );
}

/**
 * Split two-handed layout (default):
 * Left thumb slides across a single continuous horizontal rail;
 * Right thumb taps large discrete Up/Down jump buttons + adjacent Flip button.
 */
function SplitControls({
  t,
  railOffset,
  compactLandscape,
}: {
  t: Strings;
  railOffset?: boolean;
  compactLandscape?: boolean;
}) {
  const [dir, setDir] = useState<-1 | 0 | 1>(0);
  const [thumbPct, setThumbPct] = useState(50);
  const railRef = useRef<HTMLDivElement>(null);

  const updateHorizontal = (clientX: number) => {
    const rect = railRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const raw = (clientX - rect.left) / rect.width;
    const clamped = Math.max(0, Math.min(1, raw));
    const nx = clamped * 2 - 1;
    setThumbPct(Math.round(clamped * 100));

    if (nx < -0.14) {
      if (dir !== -1) haptics.light();
      setDir(-1);
      input.left = true;
      input.right = false;
    } else if (nx > 0.14) {
      if (dir !== 1) haptics.light();
      setDir(1);
      input.right = true;
      input.left = false;
    } else {
      setDir(0);
      input.left = false;
      input.right = false;
    }
  };

  const clearHorizontal = () => {
    setDir(0);
    setThumbPct(50);
    input.left = false;
    input.right = false;
  };

  const holdJump = (direction: 'up' | 'down') => ({
    onPointerDown: (event: React.PointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      event.stopPropagation();
      event.currentTarget.setPointerCapture(event.pointerId);
      input[direction] = true;
      haptics.light();
    },
    onPointerUp: (event: React.PointerEvent<HTMLButtonElement>) => {
      event.preventDefault();
      input[direction] = false;
    },
    onPointerCancel: () => {
      input[direction] = false;
    },
    onLostPointerCapture: () => {
      input[direction] = false;
    },
    onContextMenu: (event: React.MouseEvent) => event.preventDefault(),
  });

  const jumpBtnClass = compactLandscape
    ? 'pointer-events-auto flex h-12 w-16 min-h-[48px] min-w-[56px] items-center justify-center rounded-xl border border-cyan-300/30 bg-[#04101f]/80 text-cyan-100 shadow-[0_4px_0_rgba(0,0,0,0.35)] backdrop-blur transition active:translate-y-0.5 active:scale-95 active:border-[#7dffc8] active:bg-cyan-400/25'
    : 'pointer-events-auto flex h-[clamp(3.3rem,10vw,4rem)] w-[clamp(4.4rem,16vw,5.4rem)] min-h-[52px] min-w-[64px] items-center justify-center gap-1 rounded-2xl border border-cyan-300/30 bg-[#04101f]/80 text-cyan-100 shadow-[0_4px_0_rgba(0,0,0,0.35)] backdrop-blur transition active:translate-y-0.5 active:scale-95 active:border-[#7dffc8] active:bg-cyan-400/25';

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 z-10 flex items-end justify-between pr-[max(0.85rem,env(safe-area-inset-right))] ${
        compactLandscape
          ? 'bottom-[calc(env(safe-area-inset-bottom)+0.55rem)]'
          : 'bottom-[calc(env(safe-area-inset-bottom)+0.85rem)]'
      } ${
        railOffset
          ? 'pl-[max(14rem,calc(env(safe-area-inset-left)+14rem))]'
          : 'pl-[max(0.85rem,env(safe-area-inset-left))]'
      }`}
    >
      {/* Left thumb: continuous slide rail for left/right movement */}
      <div
        ref={railRef}
        role="slider"
        aria-label={`${t.dirLeft} / ${t.dirRight}`}
        aria-valuemin={-1}
        aria-valuemax={1}
        aria-valuenow={dir}
        className={`pointer-events-auto relative flex touch-none select-none items-center justify-between rounded-2xl border border-cyan-300/30 bg-[#04101f]/80 px-3 shadow-[0_5px_0_rgba(0,0,0,0.35)] backdrop-blur ${
          compactLandscape
            ? 'h-14 w-36'
            : 'h-[clamp(4rem,13vw,4.75rem)] w-[clamp(9.75rem,39vw,12.25rem)]'
        }`}
        onPointerDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
          event.currentTarget.setPointerCapture(event.pointerId);
          updateHorizontal(event.clientX);
        }}
        onPointerMove={(event) => {
          if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
          updateHorizontal(event.clientX);
        }}
        onPointerUp={clearHorizontal}
        onPointerCancel={clearHorizontal}
        onLostPointerCapture={clearHorizontal}
        onContextMenu={(event) => event.preventDefault()}
      >
        <div
          className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
            dir === -1 ? 'bg-[#7dffc8]/25 text-[#7dffc8]' : 'text-cyan-200/75'
          }`}
        >
          <ArrowLeft size={compactLandscape ? 20 : 24} />
        </div>

        {/* Visual center puck following thumb */}
        <div
          className="pointer-events-none absolute top-1/2 h-9 w-9 -translate-x-1/2 -translate-y-1/2 rounded-xl border border-cyan-300/35 bg-cyan-300/15 transition-[left] duration-75"
          style={{ left: `${Math.max(18, Math.min(82, thumbPct))}%` }}
        />

        <div
          className={`flex h-9 w-9 items-center justify-center rounded-xl transition ${
            dir === 1 ? 'bg-[#7dffc8]/25 text-[#7dffc8]' : 'text-cyan-200/75'
          }`}
        >
          <ArrowRight size={compactLandscape ? 20 : 24} />
        </div>
      </div>

      {/* Right thumb: Flip lane + vertical jump buttons */}
      <div className="pointer-events-none flex items-end gap-2">
        <div className="pb-1">
          <FlipButton t={t} compact={compactLandscape} />
        </div>
        <div className="pointer-events-none flex flex-col gap-1.5">
          <button
            className={jumpBtnClass}
            {...holdJump('up')}
            aria-label={t.dirUp}
          >
            <ArrowUp size={compactLandscape ? 20 : 22} />
            {!compactLandscape && (
              <span className="text-[9px] font-black uppercase tracking-wider text-cyan-200/80">
                {t.jumpUp}
              </span>
            )}
          </button>
          <button
            className={jumpBtnClass}
            {...holdJump('down')}
            aria-label={t.dirDown}
          >
            <ArrowDown size={compactLandscape ? 20 : 22} />
            {!compactLandscape && (
              <span className="text-[9px] font-black uppercase tracking-wider text-cyan-200/80">
                {t.jumpDown}
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Continuous unified joystick on a single pointer-captured circular surface.
 * Sliding from left/right directly into up/down registers jumps smoothly without lifting.
 */
function UnifiedJoystick({
  t,
  railOffset,
  compactLandscape,
}: {
  t: Strings;
  railOffset?: boolean;
  compactLandscape?: boolean;
}) {
  const padRef = useRef<HTMLDivElement>(null);
  const vState = useRef<-1 | 0 | 1>(0);
  const jumpTimer = useRef<number | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0, activeDir: '' });

  useEffect(() => {
    return () => {
      if (jumpTimer.current) window.clearTimeout(jumpTimer.current);
    };
  }, []);

  const triggerJump = (direction: 'up' | 'down') => {
    input[direction] = true;
    haptics.light();
    if (jumpTimer.current) window.clearTimeout(jumpTimer.current);
    jumpTimer.current = window.setTimeout(() => {
      input[direction] = false;
    }, 115);
  };

  const updateStick = (clientX: number, clientY: number) => {
    const rect = padRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const maxR = rect.width * 0.34;
    const dist = Math.hypot(dx, dy) || 1;
    const scale = dist > maxR ? maxR / dist : 1;

    const deadX = compactLandscape ? 11 : 14;
    const jumpThresholdY = compactLandscape ? 19 : 24;
    const resetThresholdY = compactLandscape ? 10 : 14;

    input.left = dx < -deadX;
    input.right = dx > deadX;

    if (dy < -jumpThresholdY && vState.current !== -1) {
      vState.current = -1;
      triggerJump('up');
    } else if (dy > jumpThresholdY && vState.current !== 1) {
      vState.current = 1;
      triggerJump('down');
    } else if (Math.abs(dy) < resetThresholdY) {
      vState.current = 0;
    }

    const activeDir =
      Math.abs(dy) >= jumpThresholdY
        ? dy < 0
          ? 'up'
          : 'down'
        : dx < -deadX
          ? 'left'
          : dx > deadX
            ? 'right'
            : '';

    setKnob({ x: Math.round(dx * scale), y: Math.round(dy * scale), activeDir });
  };

  const releaseStick = () => {
    vState.current = 0;
    input.left = false;
    input.right = false;
    setKnob({ x: 0, y: 0, activeDir: '' });
  };

  return (
    <div
      className={`pointer-events-none absolute inset-x-0 z-10 flex items-end justify-between pr-[max(0.9rem,env(safe-area-inset-right))] ${
        compactLandscape
          ? 'bottom-[calc(env(safe-area-inset-bottom)+0.55rem)]'
          : 'bottom-[calc(env(safe-area-inset-bottom)+0.85rem)]'
      } ${
        railOffset
          ? 'pl-[max(14rem,calc(env(safe-area-inset-left)+14rem))]'
          : 'pl-[max(0.9rem,env(safe-area-inset-left))]'
      }`}
    >
      <div
        ref={padRef}
        aria-label={t.dpad}
        className={`pointer-events-auto relative touch-none select-none rounded-full border-2 border-cyan-300/30 bg-[#04101f]/75 shadow-[0_6px_0_rgba(0,0,0,0.35)] backdrop-blur ${
          compactLandscape
            ? 'h-28 w-28'
            : 'h-[clamp(8.5rem,27vw,10.5rem)] w-[clamp(8.5rem,27vw,10.5rem)]'
        }`}
        onPointerDown={(event) => {
          event.preventDefault();
          event.stopPropagation();
          event.currentTarget.setPointerCapture(event.pointerId);
          updateStick(event.clientX, event.clientY);
        }}
        onPointerMove={(event) => {
          if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
          updateStick(event.clientX, event.clientY);
        }}
        onPointerUp={releaseStick}
        onPointerCancel={releaseStick}
        onLostPointerCapture={releaseStick}
        onContextMenu={(event) => event.preventDefault()}
      >
        <ArrowUp
          size={16}
          className={`pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 ${
            knob.activeDir === 'up' ? 'text-[#7dffc8]' : 'text-cyan-200/55'
          }`}
        />
        <ArrowDown
          size={16}
          className={`pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 ${
            knob.activeDir === 'down' ? 'text-[#7dffc8]' : 'text-cyan-200/55'
          }`}
        />
        <ArrowLeft
          size={16}
          className={`pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 ${
            knob.activeDir === 'left' ? 'text-[#7dffc8]' : 'text-cyan-200/55'
          }`}
        />
        <ArrowRight
          size={16}
          className={`pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 ${
            knob.activeDir === 'right' ? 'text-[#7dffc8]' : 'text-cyan-200/55'
          }`}
        />

        {/* Thumb knob */}
        <div
          className={`pointer-events-none absolute left-1/2 top-1/2 flex items-center justify-center rounded-full border-2 border-[#7dffc8]/70 bg-[#0c273d]/95 shadow-lg ${
            compactLandscape ? 'h-10 w-10' : 'h-12 w-12'
          }`}
          style={{
            transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))`,
          }}
        >
          <div className="h-3 w-3 rounded-full bg-[#7dffc8]/80" />
        </div>
      </div>

      <div className="pointer-events-none flex flex-col items-center gap-2 pb-1">
        <FlipButton t={t} compact={compactLandscape} />
      </div>
    </div>
  );
}

/**
 * One-handed gesture mode: continuous horizontal tracking with sliding anchor +
 * repeated vertical jumps without lifting finger.
 */
function SwipeControls({
  t,
  compactLandscape,
}: {
  t: Strings;
  compactLandscape?: boolean;
}) {
  const start = useRef({ x: 0, y: 0, active: false });
  const resetTimer = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimer.current) window.clearTimeout(resetTimer.current);
    };
  }, []);

  const jump = (direction: 'up' | 'down') => {
    input[direction] = true;
    haptics.light();
    if (resetTimer.current) window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => {
      input[direction] = false;
    }, 120);
  };

  return (
    <>
      <div
        className="pointer-events-auto absolute inset-0 z-0 touch-none"
        onPointerDown={(event) => {
          start.current = { x: event.clientX, y: event.clientY, active: true };
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (!start.current.active) return;
          const dx = event.clientX - start.current.x;
          const dy = event.clientY - start.current.y;

          if (dx < -10) {
            input.left = true;
            input.right = false;
            if (dx < -26) start.current.x = event.clientX + 26;
          } else if (dx > 10) {
            input.right = true;
            input.left = false;
            if (dx > 26) start.current.x = event.clientX - 26;
          } else {
            input.left = false;
            input.right = false;
          }

          if (Math.abs(dy) > 38) {
            jump(dy < 0 ? 'up' : 'down');
            start.current.y = event.clientY;
          }
        }}
        onPointerUp={() => {
          start.current.active = false;
          input.left = false;
          input.right = false;
        }}
        onPointerCancel={() => {
          start.current.active = false;
          input.left = false;
          input.right = false;
          input.up = false;
          input.down = false;
        }}
        onLostPointerCapture={() => {
          start.current.active = false;
          input.left = false;
          input.right = false;
        }}
        onContextMenu={(event) => event.preventDefault()}
      >
        {!compactLandscape && (
          <div className="pointer-events-none absolute inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+5.2rem)] flex justify-center">
            <div className="rounded-full border border-white/10 bg-[#04101f]/55 px-3 py-1 text-[10px] font-semibold text-cyan-100/70 backdrop-blur">
              {t.swipeHint}
            </div>
          </div>
        )}
      </div>

      <div
        className={`pointer-events-none absolute inset-x-0 z-10 flex justify-end pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] ${
          compactLandscape
            ? 'bottom-[calc(env(safe-area-inset-bottom)+0.55rem)]'
            : 'bottom-[calc(env(safe-area-inset-bottom)+0.9rem)]'
        }`}
      >
        <FlipButton t={t} compact={compactLandscape} />
      </div>
    </>
  );
}
