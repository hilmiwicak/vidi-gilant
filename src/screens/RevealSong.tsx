import { ButtonPrimary } from '../components/ButtonPrimary';
import { RevealCard } from '../components/RevealCard';
import { Screen } from '../components/Screen';
import type { CounterProps } from '../components/Screen';

/**
 * Reveal - Song, the approved "Reveal - Song" frame. The heading and card fill
 * a short phone screen, so this frame carries no ornaments.
 */
export function RevealSong({ counter, onContinue }: { counter: CounterProps; onContinue: () => void }) {
  return (
    <Screen counter={counter}>
      <div className="flex flex-1 flex-col justify-between px-5 pb-4">
        <div className="flex flex-1 flex-col justify-center gap-4">
          <h1 className="w-full font-hand text-[54px] font-bold leading-none text-accent">Something for you</h1>
          <RevealCard tone="ink" label="Tap to play the song" title="Song title (placeholder)" />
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
