/** A tiny typed event emitter. */
export class Emitter<T extends Record<string, unknown>> {
  private map = new Map<keyof T, Set<(v: any) => void>>();
  on<K extends keyof T>(event: K, fn: (value: T[K]) => void): () => void {
    if (!this.map.has(event)) this.map.set(event, new Set());
    this.map.get(event)!.add(fn);
    return () => this.map.get(event)?.delete(fn);
  }
  emit<K extends keyof T>(event: K, value: T[K]): void {
    this.map.get(event)?.forEach((fn) => fn(value));
  }
}
