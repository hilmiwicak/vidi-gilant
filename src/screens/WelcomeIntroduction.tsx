import { useRef, useState } from 'react';
import { ButtonPrimary } from '../components/ButtonPrimary';
import { PermissionAlert } from '../components/PermissionAlert';
import { Screen } from '../components/Screen';
import {
  describePermissionOutcome,
  isFullyGranted,
  missingPermissions,
  requestPermissions,
  type PermissionMessage,
  type PermissionOutcome,
} from '../hunt/permissions';

/**
 * Welcome Stage 2, the approved "Welcome - Stage 2" frame. The paragraph fills
 * the phone, so the frame keeps no ornaments here: any flower would cross the
 * text on a short viewport.
 *
 * Start requests both permissions in one tap, then stays on this Stage until
 * both are granted. Nothing is saved past the Welcome before that.
 */
export function WelcomeIntroduction({ onStart }: { onStart: () => void }) {
  const [alert, setAlert] = useState<PermissionMessage | null>(null);
  const [checking, setChecking] = useState(false);
  const outcome = useRef<Partial<PermissionOutcome>>({});
  const attemptId = useRef(0);
  const inFlight = useRef(false);
  const started = useRef(false);

  const checkPermissions = async () => {
    if (inFlight.current || started.current) return;

    inFlight.current = true;
    setChecking(true);
    const id = attemptId.current + 1;
    attemptId.current = id;
    let handedOff = false;

    try {
      const missing = missingPermissions(outcome.current);
      if (missing.length === 0) {
        started.current = true;
        handedOff = true;
        setAlert(null);
        onStart();
        return;
      }

      const results = await requestPermissions(missing);
      if (attemptId.current !== id || started.current) return;

      outcome.current = { ...outcome.current, ...results };

      if (isFullyGranted(outcome.current)) {
        started.current = true;
        handedOff = true;
        setAlert(null);
        onStart();
        return;
      }

      setAlert(describePermissionOutcome(outcome.current, { retried: id > 1 }));
    } finally {
      inFlight.current = false;
      if (!handedOff) setChecking(false);
    }
  };

  return (
    <Screen
      overlay={
        alert ? (
          <PermissionAlert
            message={alert}
            busy={checking}
            onRetry={() => void checkPermissions()}
            onClose={() => setAlert(null)}
          />
        ) : undefined
      }
    >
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
          label={checking ? 'Checking…' : 'Start'}
          height={60}
          labelClassName="text-[22px]"
          className="w-full"
          disabled={checking}
          onClick={() => void checkPermissions()}
        />
      </div>
    </Screen>
  );
}
