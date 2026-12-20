import { useEffect, useState } from 'preact/hooks';
import { getVoices, isTtsAvailable, pickVoices } from '../speech/tts';
import { useApp } from './AppContext';

type Voices = { A: SpeechSynthesisVoice | null; B: SpeechSynthesisVoice | null; ready: boolean; available: boolean };

/** The two dialog voices for the chosen accent. */
export function useVoices(): Voices {
  const { settings } = useApp();
  const [v, setV] = useState<Voices>({ A: null, B: null, ready: false, available: isTtsAvailable() });
  useEffect(() => {
    let alive = true;
    getVoices().then((all) => {
      if (!alive) return;
      const picked = pickVoices(all, settings.accent, { A: settings.voiceA, B: settings.voiceB });
      setV({ ...picked, ready: true, available: isTtsAvailable() && !!picked.A });
    });
    return () => { alive = false; };
  }, [settings.accent, settings.voiceA, settings.voiceB]);
  return v;
}
