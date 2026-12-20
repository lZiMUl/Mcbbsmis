import { scheduleInterval } from './ticker/tickerScheduler';
import TickerStore from './ticker/tickerStore';

class TickerService<T> {
  private readonly store: TickerStore<T> = new TickerStore<T>();

  public getData<V extends T>(key: string): V | null {
    return this.store.get<V>(key);
  }

  public setData(key: string, value: T): void {
    this.store.set(key, value);
  }

  public tick(cb: () => void, time: number = 1): void {
    scheduleInterval(cb, time);
  }
}

export default TickerService;
