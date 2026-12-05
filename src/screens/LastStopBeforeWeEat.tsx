import { FlowerRedGold } from '../components/Art';
import { ButtonPrimary } from '../components/ButtonPrimary';
import { OrnamentBox, Screen } from '../components/Screen';
import type { CounterProps } from '../components/Screen';

// Copied from the approved "Last-Stop congratulation - Stage 2" frame.
const wording = `I would like to extend my deepest gratitude to you. You have been my sunshine for all my gloomy days. Semoga kita langgeng terus ya dan tetap melanjutkan hari-hari ulang tahun ke depannya bersama.

Makasih udah mau sabar sama aku yang dimana aku tau kadang sifat aku bikin km geleng2 kepala hehe.

Mungkin kita berdua masih banyak kekurangan dan harus terus belajar satu sama lain, jadi sabar2 ya dan terus mengenal satu sama lain.

Maaf ya kalo kadonya atau hadiahnya masih banyak kekurangan. Let's get on to next year's chapter, shall we? I love you sayang🤍. Makan yuk.`;

/** Last-Stop congratulation Stage 2, the approved "before we eat..." frame. */
export function LastStopBeforeWeEat({ counter, onContinue }: { counter: CounterProps; onContinue: () => void }) {
  return (
    <Screen
      counter={counter}
      ornaments={
        <>
          <OrnamentBox x={300} y={66}>
            <FlowerRedGold />
          </OrnamentBox>
        </>
      }
    >
      <div className="flex min-h-0 flex-1 flex-col gap-4 px-5 pb-4">
        <h1 className="w-full shrink-0 font-hand text-[48px] font-bold leading-none text-accent">before we eat...</h1>
        <div className="motion-card flex min-h-0 flex-1 flex-col overflow-y-auto rounded-control bg-surface p-5 ring-2 ring-ink ring-inset">
          <p className="w-full whitespace-pre-line font-body text-[18px] leading-[1.3] text-ink">{wording}</p>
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
