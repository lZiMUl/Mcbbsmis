class TickerStore<T> {
  private readonly cache: Map<string, T> = new Map<string, T>();

  public get<V extends T>(key: string): V | null {
    return this.cache.has(key) ? (this.cache.get(key) as V) : null;
  }

  public set(key: string, value: T): void {
    this.cache.set(key, value);
  }
}

export default TickerStore;
