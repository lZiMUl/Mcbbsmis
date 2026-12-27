import { cancelInterval, scheduleInterval } from './ticker/tickerScheduler';
import TickerStore from './ticker/tickerStore';

class TickerService<T> {
  private readonly store: TickerStore<T> = new TickerStore<T>();
  private handle: ReturnType<typeof scheduleInterval> | undefined = void 0;

  public getData<V extends T>(key: string): V | null {
    return this.store.get<V>(key);
  }

  public setData(key: string, value: T): void {
    this.store.set(key, value);
  }

  public tick(cb: () => void, time: number = 1): void {
    if (this.handle !== void 0) {
      return;
    }
    this.handle = scheduleInterval(cb, time);
  }

  public stop(): void {
    if (this.handle === void 0) {
      return;
    }
    cancelInterval(this.handle);
    this.handle = void 0;
  }
}

export default TickerService;
