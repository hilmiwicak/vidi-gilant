import { useCallback, useEffect, useRef, useState } from 'react';
import { FlowerRedGold } from '../components/Art';
import { ButtonOutline } from '../components/ButtonOutline';
import { ButtonPrimary } from '../components/ButtonPrimary';
import { CodeModal, type CodeResult } from '../components/CodeModal';
import { Icon } from '../components/Icon';
import { PermissionAlert } from '../components/PermissionAlert';
import { Ornament, OrnamentBox, Screen } from '../components/Screen';

import type { CounterProps } from '../components/Screen';

import { createArrivalStreak } from '../hunt/arrival';
import { pointerView, type PointerView } from '../hunt/pointer';
import {
  checkKnownPermissions,
  describePermissionOutcome,
  requestPermissions,
  type PermissionKind,
  type PermissionMessage,
  type PermissionOutcome,
} from '../hunt/permissions';
import type { LocationReading } from '../hunt/location';
import type { Stop } from '../hunt/types';
import { useCompassHeading, useScreenAngle } from '../hunt/useCompassHeading';
import { useLiveLocation } from '../hunt/useLiveLocation';

type PuzzleProps = {
  stop: Stop;
  counter: CounterProps;
  onSubmitCode: (code: string) => CodeResult;
  onLocationReading: (stopId: string, reading: LocationReading | null) => void;
  onAutomaticArrival: (stopId: string) => void;
};

/**
 * The Puzzle screen, compacted to fit one iPhone viewport without scrolling:
 * the gold disc takes whatever height is left over, so it stays as large as the
 * phone allows. With a heading it shows the approved arrow layout; without one
 * it keeps the approved "No compass" layout.
 */
export function Puzzle({ stop, counter, onSubmitCode, onLocationReading, onAutomaticArrival }: PuzzleProps) {
  const [clueOpen, setClueOpen] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const location = useLiveLocation(stop.id);
  const arrivalStreak = useRef(createArrivalStreak());
  const compass = useCompassHeading(stop.id);
  const screenAngleDeg = useScreenAngle();
  const [lastArrow, setLastArrow] = useState<{ stopId: string; rotationDeg: number } | null>(null);
  const pointer = pointerView(location, stop, { ...compass, screenAngleDeg });
  const hasPreviousArrow = lastArrow?.stopId === stop.id;
  const canDimPreviousArrow = hasPreviousArrow && compass.ready && compass.headingDeg !== null;
  if (pointer.kind === 'updating' && !canDimPreviousArrow) pointer.arrowRotationDeg = null;

  if (!hasPreviousArrow || (compass.ready && compass.headingDeg === null)) {
    if (lastArrow) setLastArrow(null);
  }

  const [permissionAlert, setPermissionAlert] = useState<PermissionMessage | null>(null);
  const [checkingPermissions, setCheckingPermissions] = useState(false);
  const alertOpen = useRef(false);
  const permissionAttempt = useRef(false);
  const missingPermissions = useRef<PermissionKind[]>([]);

  useEffect(() => {
    onLocationReading(stop.id, location.reading);
  }, [location.reading, onLocationReading, stop.id]);

  useEffect(() => {
    const streak = arrivalStreak.current;
    streak.reset();
    return () => streak.reset();
  }, [stop.id]);

  useEffect(() => {
    if (location.status === 'updating') {
      arrivalStreak.current.reset();
      return;
    }

    if (arrivalStreak.current.update(stop, location.latestSample)) onAutomaticArrival(stop.id);
  }, [location.latestSample, location.status, onAutomaticArrival, stop]);

  const openPermissionAlert = useCallback((names: PermissionKind[], retried: boolean) => {
    missingPermissions.current = names;
    const outcome = Object.fromEntries(names.map((name) => [name, { state: 'denied' }])) as Partial<PermissionOutcome>;
    alertOpen.current = true;
    setPermissionAlert(describePermissionOutcome(outcome, { retried, context: 'continue' }));
  }, []);

  // A reload can restore straight to a Puzzle. Only a known denial opens the
  // recovery flow; an unknown permission state never blocks the screen.
  useEffect(() => {
    let active = true;

    checkKnownPermissions().then((known) => {
      if (!active) return;

      const missing: PermissionKind[] = [];
      if (known.location === 'denied') missing.push('location');
      if (known.compass === 'denied') missing.push('compass');
      if (missing.length > 0) openPermissionAlert(missing, false);
    });

    return () => {
      active = false;
    };
  }, [stop.id, openPermissionAlert]);

  // A PERMISSION_DENIED from the tracker is definitive; a timeout is not.
  useEffect(() => {
    if (location.permissionDenied && !alertOpen.current) openPermissionAlert(['location'], false);
  }, [location.permissionDenied, openPermissionAlert]);

  const closePermissionAlert = () => {
    alertOpen.current = false;
    setPermissionAlert(null);
  };

  const retryPermissions = async () => {
    if (permissionAttempt.current) return;

    permissionAttempt.current = true;
    setCheckingPermissions(true);

    try {
      const names = missingPermissions.current;
      const results = await requestPermissions(names);
      const stillMissing = names.filter((name) => results[name]?.state !== 'granted');

      if (stillMissing.length === 0) {
        closePermissionAlert();
        if (results.location?.state === 'granted') location.refresh();
        return;
      }

      missingPermissions.current = stillMissing;
      alertOpen.current = true;
      setPermissionAlert(describePermissionOutcome(results, { retried: true, context: 'continue' }));
    } finally {
      permissionAttempt.current = false;
      setCheckingPermissions(false);
    }
  };

  // Longer Puzzles step down a size so the heading can never crowd the disc
  // off the bottom of a short phone screen.
  const leadSize = stop.puzzle.lead.length > 26 ? 'text-[26px]' : 'text-[30px]';
  const phraseSize = stop.puzzle.phrase.length > 18 ? 'text-[36px]' : 'text-[42px]';

  return (
    <Screen
      counter={counter}
      overlay={
        <>
          {clueOpen ? <Clue clue={stop.puzzle.clue} onClose={() => setClueOpen(false)} /> : null}
          {codeOpen ? <CodeModal onSubmitCode={onSubmitCode} onClose={() => setCodeOpen(false)} /> : null}
          {permissionAlert ? (
            <PermissionAlert
              message={permissionAlert}
              busy={checkingPermissions}
              onRetry={() => void retryPermissions()}
              onClose={closePermissionAlert}
            />
          ) : null}
        </>
      }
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
        <div className="motion-stagger flex flex-col">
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
          className="motion-control motion-delay-1 w-full"
          onClick={() => setClueOpen(true)}
        />
        <Pointer
          view={pointer}
          onArrowRendered={(rotationDeg) => {
            setLastArrow((current) => {
              if (rotationDeg === null) return current?.stopId === stop.id ? null : current;
              return current?.stopId === stop.id && current.rotationDeg === rotationDeg
                ? current
                : { stopId: stop.id, rotationDeg };
            });
          }}
        />
        <ButtonOutline
          icon="refresh"
          label="Refresh location"
          className="motion-control motion-delay-2 w-full"
          onClick={location.refresh}
        />
        <ButtonOutline
          icon="key"
          label="Need a Code?"
          className="motion-control motion-delay-2 w-full"
          onClick={() => setCodeOpen(true)}
        />
      </div>
    </Screen>
  );
}

/**
 * The gold disc with the arrow and distance, or the documented non-distance
 * states. The disc fills the row it is given (between the Clue button and the
 * buttons below), and its contents scale with it via container query units.
 * Distance sits below the disc only when there is a usable arrow; otherwise it
 * moves inside, as in the approved "No compass" frame.
 */
function Pointer({
  view,
  onArrowRendered,
}: {
  view: PointerView;
  onArrowRendered: (rotationDeg: number | null) => void;
}) {
  const arrowRotation = view.kind === 'distance' || view.kind === 'updating' ? view.arrowRotationDeg : null;
  useEffect(() => onArrowRendered(arrowRotation), [arrowRotation, onArrowRendered]);
  const hasArrow = arrowRotation !== null;
  const showLocationIcon = view.kind === 'weak' || view.kind === 'unavailable';
  const updating = view.kind === 'updating';
  const announcement =
    view.kind === 'distance'
      ? `${view.distanceText}${view.weak ? '. Weak signal. This distance may be off.' : ''}`
      : view.kind === 'updating'
        ? 'Updating…'
        : view.kind === 'weak'
          ? 'On hold. Weak signal. This distance may be off.'
          : "On hold. Your location isn't coming through right now.";

  return (
    <div className="motion-pointer flex min-h-0 w-full flex-1 flex-col items-center gap-1">
      {/* Heading changes rotate an aria-hidden icon, never this live region. */}
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>
      <div className="flex min-h-[80px] w-full flex-1 items-center justify-center">
        <div
          className="motion-disc relative flex aspect-square h-full max-h-[236px] items-center justify-center rounded-full bg-gold text-ink"
          style={{ containerType: 'inline-size' }}
        >
          {hasArrow ? (
            <Icon
              name="navigation"
              size="54cqw"
              weight={700}
              rotate={arrowRotation}
              className={updating ? 'opacity-30' : ''}
            />
          ) : null}
          {!hasArrow && view.kind === 'distance' ? <DistanceText text={view.distanceText} /> : null}
          {!hasArrow && updating ? <UpdatingText /> : null}
          {showLocationIcon ? <Icon name="location_on" size="54cqw" weight={700} /> : null}
        </div>
      </div>

      {hasArrow && view.kind === 'distance' ? <DistanceBelow text={view.distanceText} /> : null}
      {hasArrow && updating ? <UpdatingBelow /> : null}

      {view.kind === 'weak' || view.kind === 'unavailable' ? (
        <p className="font-display text-[30px] font-extrabold leading-[1.1] text-ink">On hold</p>
      ) : null}

      {view.kind === 'distance' && view.far ? <FarNote /> : null}
      {(view.kind === 'distance' && view.weak) || view.kind === 'weak' ? <WeakNote /> : null}
      {view.kind === 'unavailable' ? <NoLocationNote /> : null}
    </div>
  );
}

function DistanceText({ text }: { text: string }) {
  const size = text.length > 6 ? 'text-[21cqw]' : 'text-[26cqw]';

  return <p className={`whitespace-nowrap font-display ${size} font-extrabold leading-[1.1] text-ink`}>{text}</p>;
}

function DistanceBelow({ text }: { text: string }) {
  return <p className="whitespace-nowrap font-display text-[44px] font-extrabold leading-[1.05] text-ink">{text}</p>;
}

function UpdatingText() {
  return <p className="font-display text-[16cqw] font-extrabold leading-[1.2] text-ink">Updating…</p>;
}

function UpdatingBelow() {
  return <p className="whitespace-nowrap font-display text-[36px] font-extrabold leading-[1.05] text-ink">Updating…</p>;
}

function FarNote() {
  return <p className="font-hand text-[40px] font-bold leading-none text-accent">still a way to go</p>;
}

function WeakNote() {
  return (
    <p className="w-full text-center font-body text-[18px] font-semibold leading-[1.25] text-ink">
      Weak signal.
      <br />
      This distance may be off.
    </p>
  );
}

function NoLocationNote() {
  return (
    <p className="w-full text-center font-body text-[18px] font-semibold leading-[1.25] text-ink">
      Your location isn't coming through right now.
    </p>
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
