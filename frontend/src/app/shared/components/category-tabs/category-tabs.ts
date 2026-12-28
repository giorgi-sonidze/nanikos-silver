import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  afterRenderEffect,
  input,
  output,
  viewChild,
} from '@angular/core';

/** Row of category filters, "all" first. */
@Component({
  selector: 'app-category-tabs',
  template: `
    <nav #tabs class="tabs" aria-label="კატეგორიები">
      <button
        type="button"
        class="tab"
        [class.is-active]="!selected()"
        [attr.aria-pressed]="!selected()"
        (click)="selectedChange.emit(null)"
      >
        ყველა
      </button>
      @for (c of items(); track c.id) {
        <button
          type="button"
          class="tab"
          [class.is-active]="selected() === c.id"
          [attr.aria-pressed]="selected() === c.id"
          (click)="selectedChange.emit(c.id)"
        >
          {{ c.name }}
        </button>
      }
    </nav>
  `,
  styleUrl: './category-tabs.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CategoryTabs {
  readonly items = input.required<{ id: number; name: string }[]>();
  readonly selected = input.required<number | null>();
  readonly selectedChange = output<number | null>();

  private readonly tabs = viewChild.required<ElementRef<HTMLElement>>('tabs');

  constructor() {
    // On narrow screens the row scrolls: keep the active category in sight.
    afterRenderEffect(() => {
      this.selected();
      this.items();
      const row = this.tabs().nativeElement;
      const active = row.querySelector<HTMLElement>('.is-active');
      if (active) row.scrollLeft = active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2;
    });
  }
}
