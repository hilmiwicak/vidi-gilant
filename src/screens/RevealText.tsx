import { ButtonPrimary } from '../components/ButtonPrimary';
import { Ornament, Screen } from '../components/Screen';
import type { CounterProps } from '../components/Screen';

type RevealTextProps = {
  body: string;
  counter: CounterProps;
  onContinue: () => void;
};

/** Reveal - Text, the approved "Reveal - Text" frame. */
export function RevealText({ body, counter, onContinue }: RevealTextProps) {
  return (
    <Screen
      counter={counter}
      ornaments={
        <>
          <Ornament icon="star" x={310} y={110} size={30} tone="gold" rotate={-10} />
        </>
      }
    >
      <div className="flex flex-1 flex-col justify-between px-5 pb-4">
        <div className="flex flex-1 flex-col justify-center gap-4">
          <h1 className="w-full font-hand text-[54px] font-bold leading-none text-accent">Something for you</h1>
          <div className="motion-card w-full rounded-control bg-surface p-6 ring-2 ring-ink ring-inset">
            <p className="w-full font-body text-[22px] font-semibold leading-[1.3] text-ink">{body}</p>
          </div>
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
