import { Injectable, signal } from '@angular/core';

export type ToastKind = 'success' | 'error' | 'info';

export interface Toast {
  id: number;
  kind: ToastKind;
  text: string;
  /** A toast with the same key is updated in place, so repeated actions do not pile up. */
  key?: string;
}

@Injectable({ providedIn: 'root' })
export class ToastService {
  private nextId = 1;
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();
  readonly toasts = signal<Toast[]>([]);

  success(text: string, duration?: number, key?: string): void {
    this.show('success', text, duration, key);
  }

  error(text: string, key?: string): void {
    this.show('error', text, 6000, key);
  }

  info(text: string, key?: string): void {
    this.show('info', text, 2600, key);
  }

  dismiss(id: number): void {
    clearTimeout(this.timers.get(id));
    this.timers.delete(id);
    this.toasts.update((list) => list.filter((t) => t.id !== id));
  }

  private show(kind: ToastKind, text: string, duration = 3800, key?: string): void {
    const shown = key ? this.toasts().find((t) => t.key === key) : undefined;
    const toast: Toast = { id: shown?.id ?? this.nextId++, kind, text, key };
    this.toasts.update((list) =>
      shown ? list.map((t) => (t === shown ? toast : t)) : [...list.slice(-2), toast],
    );
    clearTimeout(this.timers.get(toast.id));
    this.timers.set(
      toast.id,
      setTimeout(() => this.dismiss(toast.id), duration),
    );
  }
}
