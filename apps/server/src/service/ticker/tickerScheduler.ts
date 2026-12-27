import { clearInterval, setInterval } from 'node:timers';

export function scheduleInterval(
  callback: () => void,
  seconds: number
): ReturnType<typeof setInterval> {
  return setInterval(callback, seconds * 1000);
}

export function cancelInterval(handle: ReturnType<typeof setInterval>): void {
  clearInterval(handle);
}
