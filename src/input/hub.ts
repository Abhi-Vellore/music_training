export type Unsubscribe = () => void;

type Listener = () => void;

/**
 * Merges every input source (headphone buttons, screen taps) into two logical
 * actions. Drills subscribe here and never learn which source fired.
 */
export class InputHub {
  private primaryListeners = new Set<Listener>();
  private secondaryListeners = new Set<Listener>();

  onPrimary(fn: Listener): Unsubscribe {
    this.primaryListeners.add(fn);
    return () => this.primaryListeners.delete(fn);
  }

  onSecondary(fn: Listener): Unsubscribe {
    this.secondaryListeners.add(fn);
    return () => this.secondaryListeners.delete(fn);
  }

  emitPrimary(): void {
    for (const fn of [...this.primaryListeners]) fn();
  }

  emitSecondary(): void {
    for (const fn of [...this.secondaryListeners]) fn();
  }

  clear(): void {
    this.primaryListeners.clear();
    this.secondaryListeners.clear();
  }
}
