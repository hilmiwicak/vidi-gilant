import { FlowerRedGold } from '../components/Art';
import { ButtonPrimary } from '../components/ButtonPrimary';
import { Icon } from '../components/Icon';
import { OrnamentBox, Screen } from '../components/Screen';
import type { CounterProps } from '../components/Screen';

/** The dinner-first heading, shown before Salt & Sizzle's Puzzle. */
export function HeadingToDinner({ counter, onContinue }: { counter: CounterProps; onContinue: () => void }) {
  return (
    <Screen
      counter={counter}
      ornaments={
        <OrnamentBox x={290} y={66}>
          <FlowerRedGold />
        </OrnamentBox>
      }
    >
      <div className="flex flex-1 flex-col justify-between px-5 pb-4">
        <div className="flex flex-1 flex-col justify-center gap-5">
          <div className="motion-disc flex h-28 w-28 items-center justify-center rounded-full bg-gold text-ink">
            <Icon name="dinner_dining" size={64} weight={700} />
          </div>
          <h1 className="w-full font-display text-[42px] font-extrabold leading-[1.08] text-ink">
            Kita dinner dulu ya baru muter-muter
          </h1>
          <p className="w-full font-hand text-[42px] font-bold leading-none text-accent">Makan dulu, yuk!</p>
        </div>
        <ButtonPrimary
          icon="arrow_forward"
          label="See the dinner Puzzle"
          height={60}
          labelClassName="text-[22px]"
          className="w-full"
          onClick={onContinue}
        />
      </div>
    </Screen>
  );
}
