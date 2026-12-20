import { DeviceCheck } from '../screens/DeviceCheck';
import { getRecognizer } from './recognizer';

export function App() {
  return (
    <>
      <header class="screen" style="padding-bottom:0">
        <p class="muted" style="margin:0">Gündelik İngilizce</p>
      </header>
      <DeviceCheck recognizer={getRecognizer()} />
    </>
  );
}
