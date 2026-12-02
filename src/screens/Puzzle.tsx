import { useState } from 'react';
import { FlowerRedGold } from '../components/Art';
import { ButtonOutline } from '../components/ButtonOutline';
import { ButtonPrimary } from '../components/ButtonPrimary';
import { Icon } from '../components/Icon';
import { Ornament, OrnamentBox, Screen } from '../components/Screen';
import { TextLink } from '../components/TextLink';
import type { CounterProps } from '../components/Screen';
import type { Stop } from '../hunt/types';

type PuzzleProps = {
  stop: Stop;
  counter: CounterProps;
  /** Temporary Phase 3 route to Arrival; Phase 5 replaces it with the Fallback ladder. */
  onImHere: () => void;
};

// Phase 4 replaces these with the live distance and bearing.
const PLACEHOLDER_DISTANCE = '450 m';
const PLACEHOLDER_BEARING = 28;

/**
 * The Puzzle screen, the approved "Puzzle - Puzzle" frame, compacted to fit one
 * iPhone viewport: the gold disc takes whatever height is left over, so it stays
 * as large as the phone allows, and a long Puzzle steps down one type size.
 */
export function Puzzle({ stop, counter, onImHere }: PuzzleProps) {
  const [clueOpen, setClueOpen] = useState(false);
  // Longer Puzzles step down a size so the heading can never crowd the disc
  // off the bottom of a short phone screen.
  const leadSize = stop.puzzle.lead.length > 26 ? 'text-[26px]' : 'text-[30px]';
  const phraseSize = stop.puzzle.phrase.length > 18 ? 'text-[36px]' : 'text-[42px]';

  return (
    <Screen
      counter={counter}
      overlay={clueOpen ? <Clue clue={stop.puzzle.clue} onClose={() => setClueOpen(false)} /> : undefined}
      ornaments={
        <>
          <Ornament icon="star" x={8} bottom={2} size={26} tone="gold" rotate={12} />
          <OrnamentBox x={304} bottom={-80}>
            <FlowerRedGold />
          </OrnamentBox>
        </>
      }
    >
      <div className="flex min-h-0 flex-1 flex-col gap-1.5 px-5 pb-1">
        <div className="flex flex-col">
          <h1 className={`w-full font-display ${leadSize} font-extrabold leading-[1.05] text-ink`}>
            {stop.puzzle.lead}
          </h1>
          <p className={`w-full font-hand ${phraseSize} font-extrabold leading-none text-accent`}>
            {stop.puzzle.phrase}
          </p>
        </div>
        <ButtonPrimary
          icon="lightbulb"
          label="Need a Clue?"
          height={56}
          labelClassName="text-[20px]"
          className="w-full"
          onClick={() => setClueOpen(true)}
        />
        <div className="flex min-h-0 w-full flex-1 flex-col items-center justify-center gap-0.5">
          <div className="flex min-h-[80px] w-full flex-1 items-center justify-center">
            <div className="relative flex aspect-square h-full max-h-[236px] items-center justify-center rounded-full bg-gold">
              <Icon name="navigation" size={128} weight={700} rotate={PLACEHOLDER_BEARING} />
            </div>
          </div>
          <p className="font-display text-[40px] font-extrabold leading-[1.1] text-ink">{PLACEHOLDER_DISTANCE}</p>
        </div>
        <ButtonOutline icon="refresh" label="Refresh location" className="w-full" />
        <TextLink label="Having trouble" sub="at the location?" onClick={onImHere} />
      </div>
    </Screen>
  );
}

/** The Clue card over a dimmed screen; the whole overlay dismisses on tap. */
function Clue({ clue, onClose }: { clue: string; onClose: () => void }) {
  return (
    <div role="presentation" className="absolute inset-0 overflow-y-auto bg-ink/65" onClick={onClose}>
      <div className="flex min-h-full flex-col px-5 pb-5 pt-[260px]">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clue-heading"
          className="flex flex-col gap-4 rounded-control bg-surface p-6 pt-7 ring-2 ring-ink ring-inset"
          onClick={(event) => event.stopPropagation()}
        >
          <h2 id="clue-heading" className="font-hand text-[44px] font-extrabold leading-tight text-accent">
            Clue
          </h2>
          <p className="font-body text-[22px] font-semibold leading-[1.3] text-ink">{clue}</p>
          <ButtonPrimary icon="check" label="Got it" height={56} className="w-full" onClick={onClose} />
        </div>
      </div>
    </div>
  );
}
