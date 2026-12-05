import { useRef, useState } from 'react';
import { ButtonOutline } from './ButtonOutline';
import { ButtonPrimary } from './ButtonPrimary';
import { Modal } from './Modal';

export type CodeResult = 'arrival' | 'admin' | 'invalid';

export function CodeModal({
  onSubmitCode,
  onClose,
}: {
  onSubmitCode: (code: string) => CodeResult;
  onClose: () => void;
}) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const submitting = useRef(false);

  const submit = () => {
    if (submitting.current) return;
    submitting.current = true;
    const result = onSubmitCode(code);
    if (result === 'invalid') {
      setError('Hmm, that Code does not fit this Stop. Coba cek lagi ya.');
      submitting.current = false;
      return;
    }
    onClose();
  };

  return (
    <Modal labelledBy="code-heading" onClose={onClose}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <div>
          <h2 id="code-heading" className="font-hand text-[44px] font-bold leading-none text-accent">
            Got a Code?
          </h2>
          <p className="mt-2 font-body text-[18px] leading-snug text-ink">Masukin Code untuk Stop ini ya.</p>
        </div>
        <label htmlFor="stop-code" className="font-body text-[18px] font-semibold">
          Code
        </label>
        <input
          id="stop-code"
          name="code"
          type="text"
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            setError('');
          }}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          aria-describedby={error ? 'code-error' : undefined}
          aria-invalid={Boolean(error)}
          className="min-h-14 w-full rounded-control bg-surface px-4 font-body text-[20px] text-ink ring-2 ring-ink ring-inset"
        />
        {error ? (
          <p id="code-error" role="alert" className="font-body text-[17px] font-semibold leading-snug text-accent">
            {error}
          </p>
        ) : null}
        <ButtonPrimary type="submit" icon="key" label="Use this Code" height={56} className="w-full" />
        <ButtonOutline label="Cancel" className="w-full" onClick={onClose} />
      </form>
    </Modal>
  );
}
