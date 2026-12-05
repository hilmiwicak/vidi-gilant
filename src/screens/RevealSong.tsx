import { ButtonPrimary } from '../components/ButtonPrimary';
import { Screen } from '../components/Screen';
import type { CounterProps } from '../components/Screen';

type RevealSongProps = {
  spotifyUri: string;
  counter: CounterProps;
  onContinue: () => void;
};

/** Cold Moo's Spotify Reveal. Continue never depends on playback or network access. */
export function RevealSong({ spotifyUri, counter, onContinue }: RevealSongProps) {
  const trackId = spotifyUri.split(':').at(-1) ?? '';

  return (
    <Screen counter={counter}>
      <div className="flex flex-1 flex-col justify-between gap-4 px-5 pb-4">
        <div className="flex flex-1 flex-col justify-center gap-4">
          <h1 className="w-full font-hand text-[54px] font-bold leading-none text-accent">Something for you</h1>
          <iframe
            title="Timur on Spotify"
            src={`https://open.spotify.com/embed/track/${encodeURIComponent(trackId)}?utm_source=generator&theme=0`}
            className="motion-card h-[352px] w-full rounded-control"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            allowFullScreen
            loading="lazy"
          />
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
