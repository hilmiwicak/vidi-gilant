import { FlowerRedGold } from '../components/Art';
import { ButtonPrimary } from '../components/ButtonPrimary';
import { Ornament, OrnamentBox, Screen } from '../components/Screen';
import type { CounterProps } from '../components/Screen';

type MissionNoPressureProps = {
  counter: CounterProps;
  onNext: () => void;
};

/** Mission Stage 3, the approved "Mission - Stage 3" frame. */
export function MissionNoPressure({ counter, onNext }: MissionNoPressureProps) {
  return (
    <Screen
      counter={counter}
      ornaments={
        <>
          <Ornament icon="star" x={304} size={28} tone="gold" rotate={12} bottom={196} />
          <Ornament icon="sunny" x={200} size={30} tone="gold" bottom={146} />
          <Ornament icon="favorite" x={318} size={24} tone="red" rotate={-8} bottom={130} />
          <OrnamentBox x={-38} bottom={94}>
            <FlowerRedGold />
          </OrnamentBox>
        </>
      }
    >
      <div className="flex flex-1 flex-col justify-between px-5 pb-7">
        <div className="flex flex-1 flex-col justify-center gap-5 pt-[46px]">
          <h1 className="w-full font-display text-[44px] font-extrabold leading-[1.05] text-ink">No pressure</h1>
          <p className="w-full font-body text-[20px] font-medium leading-[1.35] text-ink">
            The counter is only for you. It never changes the Hunt.
          </p>
          <p className="w-full font-hand text-[44px] font-bold leading-none text-accent">Ready for Puzzle 1?</p>
        </div>
        <ButtonPrimary
          icon="arrow_forward"
          label="See Puzzle 1"
          height={64}
          labelClassName="text-[22px]"
          className="w-full"
          onClick={onNext}
        />
      </div>
    </Screen>
  );
}
