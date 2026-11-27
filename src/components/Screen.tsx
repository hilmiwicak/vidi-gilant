import type { ReactNode } from 'react';
import { BoxesCounter } from './BoxesCounter';
import { Icon } from './Icon';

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
      className={`absolute ${tone === 'gold' ? 'text-gold' : 'text-accent'}`}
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
    <div className="absolute" style={{ left: x, ...(bottom !== undefined ? { bottom } : { top: y ?? 0 }) }}>
      {children}
    </div>
  );
}

/**
 * One approved screen frame: the 390 px column with the status-bar band, the
 * content, and the invisible Admin tap zone at the top center (x 133, y 62 —
 * see docs/DESIGN.md). The band is kept because the frames are laid out below
 * it; the device draws its own bar there. `counter` is the Boxes counter held
 * at x 67, y 58 from the Mission onward; it stays on the viewport while a long
 * screen scrolls. `floating` sits above the content, `overlay` above that (the
 * Clue card), and the Admin tap zone above everything. `scroll` pins the column
 * to the viewport and scrolls only the content, so the counter and tap zone
 * stay in place. Only the ornaments are layered (`-z-10`); the content stays in
 * normal flow, and the positioned counter, Clue overlay and Admin tap zone
 * paint above it in DOM order. The tap zone is wired up in the Admin mode phase.
 */
export function Screen({
  ornaments,
  counter,
  floating,
  overlay,
  scroll = false,
  children,
}: {
  ornaments?: ReactNode;
  counter?: CounterProps;
  floating?: ReactNode;
  overlay?: ReactNode;
  scroll?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={`flex justify-center bg-ground ${scroll ? 'h-dvh' : 'min-h-dvh'}`}>
      <div
        className={`relative isolate flex w-full max-w-[390px] flex-col overflow-hidden ${
          scroll ? 'h-full' : 'min-h-[844px]'
        }`}
      >
        {ornaments ? (
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
            {ornaments}
          </div>
        ) : null}
        <div className="h-[62px] shrink-0" aria-hidden="true" />
        <div className={`flex flex-1 flex-col ${scroll ? 'min-h-0 overflow-y-auto' : ''}`}>{children}</div>
        {counter ? (
          <div className="fixed left-1/2 top-[58px] -translate-x-1/2">
            <BoxesCounter count={counter.boxes} onSubtract={counter.onSubtract} onAdd={counter.onAdd} />
          </div>
        ) : null}
        {floating}
        {overlay}
        <div aria-hidden="true" className="absolute left-1/2 top-[62px] h-14 w-[124px] -translate-x-1/2" />
      </div>
    </div>
  );
}
