import { FlowerLilyWhite } from '../components/Art';
import { ButtonPrimary } from '../components/ButtonPrimary';
import { Icon } from '../components/Icon';
import { Ornament, OrnamentBox, Screen } from '../components/Screen';
import { shortStopName } from '../hunt/format';
import type { CounterProps } from '../components/Screen';
import type { Stop } from '../hunt/types';

/** Last-Stop congratulation Stage 1, the approved "You made it!" frame. */
export function LastStopYouMadeIt({
  stop,
  counter,
  onContinue,
}: {
  stop: Stop;
  counter: CounterProps;
  onContinue: () => void;
}) {
  return (
    <Screen
      counter={counter}
      ornaments={
        <>
          <OrnamentBox x={310} y={70}>
            <FlowerLilyWhite />
          </OrnamentBox>
          <Ornament icon="sunny" x={0} y={340} size={30} tone="gold" />
          <Ornament icon="cake" x={344} y={340} size={30} tone="gold" rotate={8} />
        </>
      }
    >
      <div className="flex flex-1 flex-col justify-between px-5 pb-4">
        <div className="flex flex-1 flex-col items-center justify-center gap-4 pb-4">
          <div className="relative flex h-[236px] w-[236px] items-center justify-center">
            <div aria-hidden="true" className="absolute inset-0 rounded-full border-4 border-gold" />
            <div className="motion-disc flex h-[186px] w-[186px] items-center justify-center rounded-full bg-gold text-ink">
              <Icon name="check" size={120} weight={700} />
            </div>
          </div>
          <h1 className="w-full text-center font-display text-[48px] font-extrabold leading-[1.05] text-ink">
            You made it!
          </h1>
          <p className="w-full text-center font-hand text-[52px] font-bold leading-none text-accent">
            {shortStopName(stop.name)}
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
