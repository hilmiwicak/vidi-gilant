import { useEffect, useRef, type ReactNode } from 'react';
import { BoxesCounter } from './BoxesCounter';
import { Icon } from './Icon';

export const ADMIN_GESTURE_EVENT = 'vidi:admin-gesture';

export type CounterProps = {
  boxes: number;
  onSubtract: () => void;
  onAdd: () => void;
};

/** One small gold or red decorative icon, placed absolutely inside the screen. */
export function Ornament({
  icon,
  x,
  y,
  bottom,
  size,
  tone,
  rotate,
  flipX,
}: {
  icon: string;
  x: number;
  y?: number;
  /** Distance from the bottom, for ornaments below the content. */
  bottom?: number;
  size: number;
  tone: 'gold' | 'red';
  rotate?: number;
  flipX?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={`motion-ornament absolute ${tone === 'gold' ? 'text-gold' : 'text-accent'}`}
      style={{ left: x, ...(bottom !== undefined ? { bottom } : { top: y ?? 0 }) }}
    >
      <Icon name={icon} size={size} rotate={rotate} flipX={flipX} />
    </div>
  );
}

/** A positioned box for flower artwork, anchored to the top or the bottom. */
export function OrnamentBox({
  x,
  y,
  bottom,
  children,
}: {
  x: number;
  y?: number;
  bottom?: number;
  children: ReactNode;
}) {
  return (
    <div
      className="motion-ornament absolute"
      style={{ left: x, ...(bottom !== undefined ? { bottom } : { top: y ?? 0 }) }}
    >
      {children}
    </div>
  );
}

function AdminTapZone({ hasCounter }: { hasCounter: boolean }) {
  const taps = useRef<number[]>([]);

  return (
    <button
      type="button"
      aria-hidden="true"
      tabIndex={-1}
      className={`absolute left-1/2 h-14 w-[124px] -translate-x-1/2 opacity-0 ${
        hasCounter ? 'top-[calc(env(safe-area-inset-top,0px)+12px)]' : 'top-[calc(env(safe-area-inset-top,0px)+62px)]'
      }`}
      onClick={() => {
        const now = Date.now();
        taps.current = [...taps.current.filter((at) => now - at <= 3000), now];
        if (taps.current.length < 5) return;
        taps.current = [];
        window.dispatchEvent(new Event(ADMIN_GESTURE_EVENT));
      }}
    />
  );
}

/**
 * One approved screen frame, laid out in the space the phone actually gives us:
 * the 390 px column fills the dynamic viewport height, so a short screen never
 * pushes the document into a scroll. `counter` is the Boxes counter from the
 * Mission onward; it sits at the top and leaves a 76 px inset for the content
 * below it. `floating` sits above the content, `overlay` above that (the Clue
 * card), and the invisible Admin tap zone above everything: over the counter
 * label when there is one, otherwise at the design's y 62. Only the ornaments
 * are layered (`-z-10`); the content stays in normal flow. The content area
 * can scroll when a screen is genuinely taller than the phone (the Clue card,
 * a long letter); every screen resets to the top when it mounts, so a tap
 * never lands the next screen mid-scroll.
 */
export function Screen({
  ornaments,
  counter,
  floating,
  overlay,
  children,
}: {
  ornaments?: ReactNode;
  counter?: CounterProps;
  floating?: ReactNode;
  overlay?: ReactNode;
  children: ReactNode;
}) {
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (contentRef.current) contentRef.current.scrollTop = 0;
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, []);

  return (
    <div className="flex h-dvh justify-center bg-ground">
      <div className="relative isolate flex h-full w-full max-w-[390px] flex-col overflow-hidden">
        {ornaments ? (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            {ornaments}
          </div>
        ) : null}
        <div
          ref={contentRef}
          className={`flex min-h-0 flex-1 flex-col overflow-y-auto pb-[env(safe-area-inset-bottom,0px)] ${
            counter ? 'pt-[calc(env(safe-area-inset-top,0px)+76px)]' : 'pt-[env(safe-area-inset-top,0px)]'
          }`}
        >
          {children}
        </div>
        {counter ? (
          <div className="fixed left-1/2 top-[calc(env(safe-area-inset-top,0px)+12px)] -translate-x-1/2">
            <BoxesCounter count={counter.boxes} onSubtract={counter.onSubtract} onAdd={counter.onAdd} />
          </div>
        ) : null}
        {floating}
        {overlay}
        <AdminTapZone hasCounter={Boolean(counter)} />
      </div>
    </div>
  );
}
