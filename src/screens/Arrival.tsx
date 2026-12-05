import { FlowerLilyWhite, FlowerRedGold } from '../components/Art';
import { ButtonPrimary } from '../components/ButtonPrimary';
import { Icon } from '../components/Icon';
import { OrnamentBox, Screen } from '../components/Screen';
import { shortStopName } from '../hunt/format';
import type { CounterProps } from '../components/Screen';
import type { Stop } from '../hunt/types';

type ArrivalProps = {
  stop: Stop;
  counter: CounterProps;
  onContinue: () => void;
};

/** Arrival, the approved "Arrival" frame. The Stop name is revealed here. */
export function Arrival({ stop, counter, onContinue }: ArrivalProps) {
  return (
    <Screen
      counter={counter}
      ornaments={
        <>
          <OrnamentBox x={-40} y={70}>
            <FlowerRedGold />
          </OrnamentBox>
          <OrnamentBox x={292} y={62}>
            <FlowerLilyWhite />
          </OrnamentBox>
        </>
      }
    >
      <div className="flex flex-1 flex-col justify-between px-5 pb-4">
        <div className="flex flex-1 flex-col items-center justify-center gap-4 pb-4">
          <div className="motion-disc flex h-[200px] w-[200px] items-center justify-center rounded-full bg-gold text-ink">
            <Icon name="check" size={128} weight={700} />
          </div>
          <h1 className="w-full text-center font-display text-[48px] font-extrabold leading-[1.05] text-ink">
            You found it!
          </h1>
          <p className="w-full text-center font-hand text-[54px] font-bold leading-none text-accent">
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
