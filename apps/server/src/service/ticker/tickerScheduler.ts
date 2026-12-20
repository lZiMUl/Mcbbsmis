import { setInterval } from 'node:timers';

export function scheduleInterval(callback: () => void, seconds: number): void {
  setInterval(callback, seconds * 1000);
}
