import { FlowerRedGold } from '../components/Art';
import { ButtonPrimary } from '../components/ButtonPrimary';
import { Icon } from '../components/Icon';
import { OrnamentBox, Screen } from '../components/Screen';
import type { CounterProps } from '../components/Screen';

/** The "Heading to the last Stop" frame, shown before the dinner's Puzzle. */
export function HeadingToLastStop({ counter, onContinue }: { counter: CounterProps; onContinue: () => void }) {
  return (
    <Screen
      counter={counter}
      ornaments={
        <>
          <OrnamentBox x={290} y={66}>
            <FlowerRedGold />
          </OrnamentBox>
        </>
      }
    >
      <div className="flex flex-1 flex-col justify-between px-5 pb-4">
        <div className="flex flex-1 flex-col justify-center gap-4">
          <div className="flex h-28 w-28 items-center justify-center rounded-full bg-gold text-ink">
            <Icon name="flag" size={64} weight={700} />
          </div>
          <h1 className="w-full font-display text-[44px] font-extrabold leading-[1.05] text-ink">One Stop to go</h1>
          <p className="w-full font-body text-[20px] font-medium leading-[1.35] text-ink">
            The next one is the last. Kira-kira bakal kemana hayoo?
          </p>
          <p className="w-full font-hand text-[44px] font-bold leading-none text-accent">Ready for one more?</p>
        </div>
        <ButtonPrimary
          icon="arrow_forward"
          label="See the last Puzzle"
          height={60}
          labelClassName="text-[22px]"
          className="w-full"
          onClick={onContinue}
        />
      </div>
    </Screen>
  );
}
