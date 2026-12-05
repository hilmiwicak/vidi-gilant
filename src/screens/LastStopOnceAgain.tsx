import { FlowerLilyWhite } from '../components/Art';
import { ButtonPrimary } from '../components/ButtonPrimary';
import { Icon } from '../components/Icon';
import { Ornament, OrnamentBox, Screen } from '../components/Screen';
import type { CounterProps } from '../components/Screen';

/** Last-Stop congratulation Stage 3, the approved "Once again..." frame. */
export function LastStopOnceAgain({ counter, onContinue }: { counter: CounterProps; onContinue: () => void }) {
  return (
    <Screen
      counter={counter}
      ornaments={
        <>
          <OrnamentBox x={-60} y={66}>
            <FlowerLilyWhite />
          </OrnamentBox>
          <Ornament icon="star" x={310} y={160} size={32} tone="gold" rotate={12} />
        </>
      }
    >
      <div className="flex flex-1 flex-col justify-between px-5 pb-4">
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 pb-3">
          <div className="flex min-h-0 w-full flex-1 items-center justify-center">
            <div
              className="motion-disc flex aspect-square h-full max-h-[200px] items-center justify-center rounded-full bg-gold text-ink"
              style={{ containerType: 'inline-size' }}
            >
              <Icon name="cake" size="56cqw" weight={700} />
            </div>
          </div>
          <h1 className="w-full whitespace-pre-line text-center font-display text-[34px] font-extrabold leading-[1.05] text-ink">
            {'Once again,\nhappy birthday, Vidiana'}
          </h1>
          <p className="w-full text-center font-hand text-[30px] font-bold leading-none text-accent">
            makasih ya udah nemenin aku selama hampir dua tahun ini.
          </p>
        </div>
        <ButtonPrimary
          icon="arrow_forward"
          label="Continue"
          height={60}
          labelClassName="text-[22px]"
          className="w-full"
          onClick={onContinue}
        />
      </div>
    </Screen>
  );
}
