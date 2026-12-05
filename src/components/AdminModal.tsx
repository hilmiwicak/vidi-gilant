import { useState } from 'react';
import type { LocationReading } from '../hunt/location';
import type { Screen as HuntScreen } from '../hunt/state';
import type { Stop } from '../hunt/types';
import { ButtonOutline } from './ButtonOutline';
import { ButtonPrimary } from './ButtonPrimary';
import { Icon } from './Icon';
import { Modal } from './Modal';

export function PinModal({ onUnlock, onClose }: { onUnlock: (pin: string) => boolean; onClose: () => void }) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');

  const submit = () => {
    if (onUnlock(pin)) return;
    setError('That PIN is not right. Try again.');
  };

  return (
    <Modal labelledBy="pin-heading" onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <h2 id="pin-heading" className="font-display text-[32px] font-extrabold leading-tight">
          Admin PIN
        </h2>
        <label htmlFor="admin-pin" className="font-body text-[18px] font-semibold">
          PIN
        </label>
        <input
          id="admin-pin"
          type="password"
          inputMode="numeric"
          autoComplete="off"
          value={pin}
          onChange={(event) => {
            setPin(event.target.value);
            setError('');
          }}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'pin-error' : undefined}
          className="min-h-14 rounded-control bg-surface px-4 text-[20px] ring-2 ring-ink ring-inset"
        />
        {error ? (
          <p id="pin-error" role="alert" className="font-body text-[17px] font-semibold text-accent">
            {error}
          </p>
        ) : null}
        <ButtonPrimary type="submit" label="Open Admin" height={56} className="w-full" />
        <ButtonOutline label="Cancel" className="w-full" onClick={onClose} />
      </form>
    </Modal>
  );
}

type AdminModalProps = {
  screen: HuntScreen;
  stop?: Stop;
  stops: readonly Stop[];
  boxes: number;
  location: LocationReading | null;
  onComplete: () => void;
  onJump: (stopId: string) => void;
  onReset: () => void;
  onSetBoxes: (count: number) => void;
  onClose: () => void;
};

export function AdminModal({
  screen,
  stop,
  stops,
  boxes,
  location,
  onComplete,
  onJump,
  onReset,
  onSetBoxes,
  onClose,
}: AdminModalProps) {
  const [boxInput, setBoxInput] = useState(String(boxes));
  const [capture, setCapture] = useState('');
  const buildHash = import.meta.env.VITE_BUILD_HASH || 'local dev';

  return (
    <Modal labelledBy="admin-heading" onClose={onClose} className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <h2 id="admin-heading" className="font-display text-[32px] font-extrabold">
          Admin mode
        </h2>
        <button
          type="button"
          aria-label="Close Admin mode"
          onClick={onClose}
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-control ring-2 ring-ink ring-inset"
        >
          <Icon name="close" size={28} />
        </button>
      </div>

      <div className="rounded-control bg-ground p-3 font-body text-[16px] leading-snug ring-2 ring-ink ring-inset">
        <p>Screen: {screen.kind}</p>
        <p>Stop: {stop?.name ?? 'none'}</p>
        <p className="break-words">Build: {buildHash}</p>
      </div>

      <ButtonPrimary
        icon="check"
        label="Complete current Stop"
        height={56}
        className="w-full"
        disabled={screen.kind !== 'puzzle'}
        onClick={onComplete}
      />

      <div className="flex flex-col gap-2">
        <h3 className="font-body text-[18px] font-bold">Jump to a Puzzle</h3>
        {stops.map((item) => (
          <ButtonOutline
            key={item.id}
            label={item.id === 'salt-sizzle' ? 'Dinner' : item.name.split(',')[0]}
            className="w-full"
            onClick={() => onJump(item.id)}
          />
        ))}
      </div>

      <form
        className="flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const count = Number(boxInput);
          if (Number.isFinite(count) && count >= 0) onSetBoxes(Math.floor(count));
        }}
      >
        <label htmlFor="admin-boxes" className="font-body text-[18px] font-bold">
          Boxes count
        </label>
        <input
          id="admin-boxes"
          type="number"
          min={0}
          step={1}
          inputMode="numeric"
          value={boxInput}
          onChange={(event) => setBoxInput(event.target.value)}
          className="min-h-14 rounded-control bg-surface px-4 text-[20px] ring-2 ring-ink ring-inset"
        />
        <ButtonPrimary type="submit" label="Set Boxes count" height={56} className="w-full" />
      </form>

      <ButtonOutline
        icon="my_location"
        label="Capture here"
        className="w-full"
        onClick={() => {
          setCapture(
            location
              ? `${location.lat.toFixed(6)}, ${location.lng.toFixed(6)} (±${Math.round(location.accuracyM)} m)`
              : 'No current Puzzle reading. Return to a Puzzle and refresh location.',
          );
        }}
      />
      {capture ? <p className="break-words font-body text-[16px] leading-snug">{capture}</p> : null}

      <div className="rounded-control bg-ground p-3 font-body text-[16px] ring-2 ring-ink ring-inset">
        On-device log is not available in this build.
      </div>
      <ButtonOutline label="Reset the Hunt" className="w-full text-accent" onClick={onReset} />
    </Modal>
  );
}
