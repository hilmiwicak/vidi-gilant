import { FlowerLilyWhite, FlowerSprigRedGold } from '../components/Art';
import { ButtonPrimary } from '../components/ButtonPrimary';
import { Ornament, OrnamentBox, Screen } from '../components/Screen';

/** Welcome Stage 1, the approved "Welcome - Stage 1" frame. */
export function WelcomeGreeting({ onNext }: { onNext: () => void }) {
  return (
    <Screen
      ornaments={
        <>
          <Ornament icon="favorite" x={243} y={217} size={24} tone="red" rotate={10} />
          <Ornament icon="star" x={34} y={132} size={32} tone="gold" rotate={-12} />
          <OrnamentBox x={288} y={64}>
            <FlowerLilyWhite />
          </OrnamentBox>
        </>
      }
    >
      <div className="flex flex-1 flex-col justify-between px-5 pb-7">
        <div className="flex flex-1 flex-col items-center justify-center gap-4">
          <div className="welcome-flower flex w-full justify-center">
            <FlowerSprigRedGold />
          </div>
          <div className="flex w-full flex-col items-center">
            <h1 className="welcome-title w-full text-center font-display text-[44px] font-extrabold leading-[1.05] text-ink">
              Happy birthday,
            </h1>
            <p className="welcome-name w-full text-center font-hand text-[52px] font-bold leading-none text-accent">
              Vidiana Tryartha Ramadhani
            </p>
          </div>
        </div>
        <ButtonPrimary
          icon="arrow_forward"
          label="Next"
          height={64}
          labelClassName="text-[22px]"
          className="w-full"
          onClick={onNext}
        />
      </div>
    </Screen>
  );
}
