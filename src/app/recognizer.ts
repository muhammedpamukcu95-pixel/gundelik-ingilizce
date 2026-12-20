import { SpeechRecognizer, createSttWorker } from '../speech/stt';

let instance: SpeechRecognizer | null = null;

/** One recognizer for the whole app, so the model is loaded only once. */
export function getRecognizer(): SpeechRecognizer {
  if (!instance) instance = new SpeechRecognizer(createSttWorker, new URL('ort/', document.baseURI).href);
  return instance;
}
