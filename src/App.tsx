import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { AdminModal, PinModal } from './components/AdminModal';
import type { CodeResult } from './components/CodeModal';
import { ADMIN_GESTURE_EVENT } from './components/Screen';
import { reveals } from './hunt/data/reveals';
import { ADMIN_PIN, MASTER_CODE } from './hunt/data/admin';
import type { LocationReading } from './hunt/location';
import { useHunt } from './hunt/useHunt';
import { Arrival } from './screens/Arrival';
import { Final } from './screens/Final';
import { HeadingToDinner } from './screens/HeadingToDinner';
import { LastStopBeforeWeEat } from './screens/LastStopBeforeWeEat';
import { LastStopOnceAgain } from './screens/LastStopOnceAgain';
import { LastStopYouMadeIt } from './screens/LastStopYouMadeIt';
import { MissionKeepCount } from './screens/MissionKeepCount';
import { MissionNoPressure } from './screens/MissionNoPressure';
import { MissionYourMission } from './screens/MissionYourMission';
import { Puzzle } from './screens/Puzzle';
import { RevealSong } from './screens/RevealSong';
import { RevealText } from './screens/RevealText';
import { RevealVideo } from './screens/RevealVideo';
import { RevealVoice } from './screens/RevealVoice';
import { WelcomeGreeting } from './screens/WelcomeGreeting';
import { WelcomeIntroduction } from './screens/WelcomeIntroduction';

type AdminView = 'closed' | 'pin' | 'open';

function normalized(value: string) {
  return value.trim().toUpperCase();
}

export default function App() {
  const { state, stops, screen, dispatch } = useHunt();
  const [adminView, setAdminView] = useState<AdminView>('closed');
  const [latestLocation, setLatestLocation] = useState<{ stopId: string; reading: LocationReading } | null>(null);
  const advance = () => dispatch({ type: 'advance' });

  useEffect(() => {
    const openPin = () => setAdminView((current) => (current === 'open' ? current : 'pin'));
    window.addEventListener(ADMIN_GESTURE_EVENT, openPin);
    return () => window.removeEventListener(ADMIN_GESTURE_EVENT, openPin);
  }, []);

  const counter = {
    boxes: state.boxes,
    onSubtract: () => dispatch({ type: 'boxes', delta: -1 }),
    onAdd: () => dispatch({ type: 'boxes', delta: 1 }),
  };

  const onLocationReading = useCallback((stopId: string, reading: LocationReading | null) => {
    setLatestLocation(reading ? { stopId, reading } : null);
  }, []);

  const submitCode = (code: string): CodeResult => {
    if (normalized(code) === normalized(MASTER_CODE)) {
      setAdminView('open');
      return 'admin';
    }
    if (screen.kind !== 'puzzle' || normalized(code) !== normalized(stops[screen.stop].code)) return 'invalid';
    dispatch({ type: 'codeArrival', stopId: stops[screen.stop].id });
    return 'arrival';
  };

  let content: ReactNode;
  if (screen.kind === 'welcome' && screen.stage === 'greeting') {
    content = <WelcomeGreeting onNext={advance} />;
  } else if (screen.kind === 'welcome' && screen.stage === 'introduction') {
    content = <WelcomeIntroduction onStart={advance} />;
  } else if (screen.kind === 'mission') {
    if (screen.stage === 'your-mission') content = <MissionYourMission onNext={advance} />;
    else if (screen.stage === 'keep-a-count') content = <MissionKeepCount {...counter} onNext={advance} />;
    else content = <MissionNoPressure counter={counter} onNext={advance} />;
  } else if (screen.kind === 'headingToDinner') {
    content = <HeadingToDinner counter={counter} onContinue={advance} />;
  } else if (screen.kind === 'puzzle') {
    content = (
      <Puzzle
        stop={stops[screen.stop]}
        counter={counter}
        onSubmitCode={submitCode}
        onLocationReading={onLocationReading}
        onAutomaticArrival={(stopId) => dispatch({ type: 'automaticArrival', stopId })}
      />
    );
  } else if (screen.kind === 'arrival') {
    content = <Arrival stop={stops[screen.stop]} counter={counter} onContinue={advance} />;
  } else if (screen.kind === 'reveal') {
    const reveal = reveals[stops[screen.stop].id];
    switch (reveal.type) {
      case 'text':
        content = <RevealText body={reveal.body} counter={counter} onContinue={advance} />;
        break;
      case 'video':
        content = <RevealVideo counter={counter} onContinue={advance} />;
        break;
      case 'voice':
        content = <RevealVoice counter={counter} onContinue={advance} />;
        break;
      case 'song':
        content = <RevealSong spotifyUri={reveal.spotifyUri} counter={counter} onContinue={advance} />;
        break;
    }
  } else if (screen.kind === 'lastStop') {
    if (screen.stage === 'you-made-it') {
      content = <LastStopYouMadeIt stop={stops[stops.length - 1]} counter={counter} onContinue={advance} />;
    } else if (screen.stage === 'before-we-eat') {
      content = <LastStopBeforeWeEat counter={counter} onContinue={advance} />;
    } else {
      content = <LastStopOnceAgain counter={counter} onContinue={advance} />;
    }
  } else {
    content = <Final counter={counter} />;
  }

  const visibleStop =
    'stop' in screen ? stops[screen.stop] : screen.kind === 'lastStop' ? stops[stops.length - 1] : undefined;
  const currentLocation =
    screen.kind === 'puzzle' && latestLocation?.stopId === stops[screen.stop].id ? latestLocation.reading : null;

  return (
    <>
      <div key={state.at} className="motion-screen">
        {content}
      </div>
      {adminView === 'pin' ? (
        <PinModal
          onClose={() => setAdminView('closed')}
          onUnlock={(pin) => {
            if (pin.trim() !== ADMIN_PIN) return false;
            setAdminView('open');
            return true;
          }}
        />
      ) : null}
      {adminView === 'open' ? (
        <AdminModal
          screen={screen}
          stop={visibleStop}
          stops={stops}
          boxes={state.boxes}
          location={currentLocation}
          onClose={() => setAdminView('closed')}
          onComplete={() => {
            if (screen.kind === 'puzzle') dispatch({ type: 'completeStop', stopId: stops[screen.stop].id });
            setAdminView('closed');
          }}
          onJump={(stopId) => {
            dispatch({ type: 'jumpToStop', stopId });
            setAdminView('closed');
          }}
          onReset={() => {
            setLatestLocation(null);
            dispatch({ type: 'reset' });
            setAdminView('closed');
          }}
          onSetBoxes={(count) => dispatch({ type: 'setBoxes', count })}
        />
      ) : null}
    </>
  );
}
