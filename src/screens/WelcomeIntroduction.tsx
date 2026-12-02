import { ButtonPrimary } from '../components/ButtonPrimary';
import { Screen } from '../components/Screen';
import { requestPointerPermissions } from '../hunt/permissions';

/**
 * Welcome Stage 2, the approved "Welcome - Stage 2" frame. The paragraph fills
 * the phone, so the frame keeps no ornaments here: any flower would cross the
 * text on a short viewport.
 */
export function WelcomeIntroduction({ onStart }: { onStart: () => void }) {
  return (
    <Screen>
      <div className="flex flex-1 flex-col gap-3 px-5 pb-4">
        <div className="flex flex-1 flex-col justify-center gap-3">
          <h1 className="w-full font-display text-[42px] font-extrabold leading-[1.05] text-ink">
            guess what&apos;s waiting for you...
          </h1>
          <p className="w-full text-[20px] font-medium leading-[1.3] text-ink">
            We&apos;re going on a little adventure today. I&apos;ve picked a few Stops for you. Somewhere that has a
            significant meaning for the both of us, or somewhere important. Each Stop gives you a Puzzle for the next
            one, and if a Puzzle has you stuck, ask for a Clue. Nobody&apos;s counting. I won&apos;t say much about
            where we&apos;re going. I&apos;m just here to keep you company.
          </p>
          <p className="w-full font-hand text-[36px] font-bold leading-[1.05] text-accent">Good luck, and have fun!</p>
        </div>
        <ButtonPrimary
          icon="explore"
          label="Start"
          height={60}
          labelClassName="text-[22px]"
          className="w-full"
          onClick={() => {
            requestPointerPermissions();
            onStart();
          }}
        />
      </div>
    </Screen>
  );
}
