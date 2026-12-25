import { createContext, type ComponentChildren } from 'preact';
import { useCallback, useContext, useEffect, useMemo, useState } from 'preact/hooks';
import type { ContentBundle, ExamWord, Reading } from '../content/types';
import type { Settings, StepName, Store } from '../storage/db';
import type { SpeechRecognizer } from '../speech/stt';
import { localDay } from '../progress/day';
import { recordActivity } from '../progress/streak';

export interface AppApi {
  content: ContentBundle;
  store: Store;
  settings: Settings;
  recognizer: SpeechRecognizer;
  /** Increases whenever stored data changes, so screens can reload. */
  version: number;
  setSettings(s: Settings): Promise<void>;
  completeStep(dialogId: string, step: StepName): Promise<void>;
  /** Counts today in the streak (any finished activity). */
  recordToday(): Promise<void>;
  refresh(): void;
}

const Ctx = createContext<AppApi | null>(null);

export function AppProvider(props: {
  store: Store; content: ContentBundle; initialSettings: Settings; recognizer: SpeechRecognizer; children: ComponentChildren;
}) {
  const { store, recognizer } = props;
  const [settings, setLocal] = useState(props.initialSettings);
  const [version, setVersion] = useState(0);
  const [mine, setMine] = useState<{ words: ExamWord[]; readings: Reading[] }>({ words: [], readings: [] });
  useEffect(() => {
    let alive = true;
    Promise.all([store.getMyWords(), store.getMyReadings()]).then(([words, readings]) => alive && setMine({ words, readings }));
    return () => { alive = false; };
  }, [store, version]);
  // The user's own cards come right after the words that were correct answers in real exams.
  const content = useMemo(() => {
    if (!mine.words.length && !mine.readings.length) return props.content;
    const all = props.content.examWords;
    const cut = all.findIndex((w) => w.answered === 0);
    return { ...props.content, readings: [...mine.readings, ...props.content.readings], examWords: [...all.slice(0, cut), ...mine.words, ...all.slice(cut)] };
  }, [props.content, mine]);
  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  const setSettings = useCallback(async (s: Settings) => {
    setLocal(s);
    await store.putSettings(s);
  }, [store]);

  const recordToday = useCallback(async () => {
    await store.putStreak(recordActivity(await store.getStreak(), localDay(new Date())));
    refresh();
  }, [store, refresh]);

  const completeStep = useCallback(async (dialogId: string, step: StepName) => {
    await store.markStep(dialogId, step);
    await recordToday();
  }, [store, recordToday]);

  const api = useMemo<AppApi>(
    () => ({ content, store, settings, recognizer, version, setSettings, completeStep, recordToday, refresh }),
    [content, store, settings, recognizer, version, setSettings, completeStep, recordToday, refresh],
  );
  return <Ctx.Provider value={api}>{props.children}</Ctx.Provider>;
}

export function useApp(): AppApi {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp outside AppProvider');
  return v;
}

/** Runs an async loader and re-runs it when stored data changes. */
export function useStored<T>(load: () => Promise<T>, deps: unknown[] = []): T | undefined {
  const { version } = useApp();
  const [value, setValue] = useState<T>();
  useEffect(() => {
    let alive = true;
    load().then((v) => alive && setValue(v));
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, ...deps]);
  return value;
}
