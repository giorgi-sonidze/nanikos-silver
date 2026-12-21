import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  linkedSignal,
  output,
} from '@angular/core';

export interface PriceBounds {
  min: number;
  max: number;
}

/** `null` means no limit on that side. */
export interface PriceSelection {
  min: number | null;
  max: number | null;
}

/** Price filter: a two-thumb slider plus fields for typing exact amounts. */
@Component({
  selector: 'app-price-range',
  templateUrl: './price-range.html',
  styleUrl: './price-range.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PriceRange {
  /** Cheapest and most expensive product. */
  readonly bounds = input.required<PriceBounds>();
  readonly value = input.required<PriceSelection>();
  /** Emitted when a thumb is released or a field is left, not on every step. */
  readonly changed = output<PriceSelection>();

  protected readonly draft = linkedSignal<PriceBounds>(() => ({
    min: this.value().min ?? this.bounds().min,
    max: this.value().max ?? this.bounds().max,
  }));
  /** The draft limited to the track: typed amounts may lie outside it. */
  protected readonly shown = computed(() => {
    const { min, max } = this.bounds();
    const clamp = (n: number) => Math.min(Math.max(n, min), max);
    return { min: clamp(this.draft().min), max: clamp(this.draft().max) };
  });

  protected percent(value: number): number {
    const { min, max } = this.bounds();
    return max > min ? ((value - min) / (max - min)) * 100 : 0;
  }

  protected slide(side: keyof PriceBounds, el: HTMLInputElement): void {
    const { min, max } = this.shown();
    // Thumbs may meet but not cross.
    const n = side === 'min' ? Math.min(+el.value, max) : Math.max(+el.value, min);
    el.value = String(n);
    this.draft.set({ min, max, [side]: n });
  }

  protected type(side: keyof PriceBounds, el: HTMLInputElement): void {
    const n = el.value === '' ? NaN : Number(el.value);
    const next = { ...this.draft(), [side]: n >= 0 ? n : this.bounds()[side] };
    // Amounts typed the wrong way round are swapped rather than matching nothing.
    if (next.min > next.max) [next.min, next.max] = [next.max, next.min];
    this.draft.set(next);
    el.value = String(next[side]);
    this.commit();
  }

  protected commit(): void {
    const { min, max } = this.draft();
    const bounds = this.bounds();
    this.changed.emit({
      min: min > bounds.min ? min : null,
      max: max < bounds.max ? max : null,
    });
  }
}
