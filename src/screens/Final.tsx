import { FlowerRedGold } from '../components/Art';
import { Ornament, OrnamentBox, Screen } from '../components/Screen';
import type { CounterProps } from '../components/Screen';

/** The ending frame, the approved "Final - Boxes total" screen. */
export function Final({ counter }: { counter: CounterProps }) {
  const { boxes } = counter;
  return (
    <Screen
      counter={counter}
      ornaments={
        <>
          <OrnamentBox x={-44} y={66}>
            <FlowerRedGold />
          </OrnamentBox>
          <Ornament icon="star" x={316} y={150} size={32} tone="gold" rotate={12} />
        </>
      }
    >
      <div className="flex flex-1 flex-col px-5 pb-4">
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2">
          <p className="w-full text-center font-body text-[22px] font-semibold leading-[1.2] text-ink">
            You handed out
          </p>
          <div className="flex min-h-0 w-full flex-1 items-center justify-center">
            <div
              className="motion-final-disc flex aspect-square h-full max-h-[200px] items-center justify-center rounded-full bg-gold text-ink"
              style={{ containerType: 'inline-size' }}
            >
              <span className="motion-final-number font-display text-[52cqw] font-extrabold leading-none">{boxes}</span>
            </div>
          </div>
          <p className="w-full text-center font-display text-[38px] font-extrabold leading-[1.05] text-ink">
            {boxes === 1 ? 'box' : 'boxes'}
          </p>
          <p className="w-full text-center font-hand text-[28px] font-bold leading-none text-accent">
            ke orang-orang yang beruntung ketemu kamu hari ini
          </p>
          <div className="motion-card w-full rounded-control bg-surface p-4 ring-2 ring-ink ring-inset">
            <p className="w-full font-body text-[16px] leading-[1.25] text-ink">
              semoga orang-orang yang kamu berikan nasi kotak dilancarkan terus rezekinya dan dimudahkan segala
              urusannya.
            </p>
          </div>
        </div>
      </div>
    </Screen>
  );
}
