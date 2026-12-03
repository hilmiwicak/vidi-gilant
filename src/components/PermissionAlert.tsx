import { useEffect, useId, useRef } from 'react';
import type { PermissionMessage } from '../hunt/permissions';
import { ButtonPrimary } from './ButtonPrimary';

type PermissionAlertProps = {
  message: PermissionMessage;
  /** A retry is in flight; the button stays a real button but cannot overlap. */
  busy?: boolean;
  onRetry: () => void;
  onClose: () => void;
};

/**
 * One short, accessible in-app alert for missing location or compass access.
 * It never stacks: the caller replaces its message instead of adding alerts.
 */
export function PermissionAlert({ message, busy = false, onRetry, onClose }: PermissionAlertProps) {
  const titleId = useId();
  const bodyId = useId();
  const settingsId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    dialogRef.current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="absolute inset-0 z-20 overflow-y-auto bg-ink/65">
      <div className="flex min-h-full items-center px-5 py-8">
        <div
          ref={dialogRef}
          role="alertdialog"
          aria-modal="true"
          aria-labelledby={titleId}
          aria-describedby={message.settings ? `${bodyId} ${settingsId}` : bodyId}
          aria-busy={busy}
          tabIndex={-1}
          className="flex w-full flex-col gap-4 rounded-control bg-surface p-6 pt-7 ring-2 ring-ink ring-inset outline-none"
        >
          <h2 id={titleId} className="font-hand text-[40px] font-extrabold leading-tight text-accent">
            {message.title}
          </h2>
          <p id={bodyId} className="font-body text-[20px] font-semibold leading-[1.3] text-ink">
            {message.body}
          </p>
          {message.settings ? (
            <p id={settingsId} className="font-body text-[17px] font-medium leading-[1.35] text-ink-soft">
              {message.settings}
            </p>
          ) : null}
          <ButtonPrimary
            icon="refresh"
            label={busy ? 'Checking…' : 'Try again'}
            height={56}
            labelClassName="text-[20px]"
            className="w-full"
            disabled={busy}
            onClick={onRetry}
          />
          <button type="button" onClick={onClose} className="py-1 font-body text-[17px] font-bold text-ink underline">
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
