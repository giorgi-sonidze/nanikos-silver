import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  inject,
  viewChild,
} from '@angular/core';

import { ToastService } from '../../../core/services/toast.service';
import { Icon } from '../icon/icon';

@Component({
  selector: 'app-toast-outlet',
  imports: [Icon],
  template: `
    <div #stack popover="manual" class="stack" aria-live="polite" aria-atomic="false">
      @for (t of toasts.toasts(); track t.id) {
        <div class="toast" [class]="'toast toast--' + t.kind" role="status" animate.leave="is-leaving">
          <app-icon [name]="t.kind === 'error' ? 'alert' : 'check'" [size]="18" />
          <span>{{ t.text }}</span>
          <button type="button" (click)="toasts.dismiss(t.id)" aria-label="დახურვა">
            <app-icon name="close" [size]="16" />
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    /* A popover, so that it is drawn above modal dialogs. The rest undoes its defaults. */
    .stack {
      position: fixed;
      z-index: 1000;
      inset: calc(var(--header-h) + 12px) 12px auto;
      display: flex;
      flex-direction: column;
      gap: 8px;
      width: auto;
      height: auto;
      margin: 0;
      padding: 0;
      overflow: visible;
      color: inherit;
      background: none;
      border: 0;
      pointer-events: none;
    }
    /* Phones: under the header, clear of the order bar. Larger screens: bottom corner. */
    @media (min-width: 768px) {
      .stack {
        inset: auto 24px 24px auto;
        width: 340px;
      }
    }
    .toast {
      display: flex;
      align-items: flex-start;
      gap: 10px;
      padding: 14px 16px;
      font-size: var(--fs-sm);
      line-height: 1.5;
      color: var(--charcoal);
      background: var(--ivory);
      border: 1px solid var(--line);
      border-left: 2px solid var(--dusty-rose);
      border-radius: var(--radius-sm);
      box-shadow: var(--shadow-soft);
      pointer-events: auto;
      animation: toast-in 0.4s var(--ease);
    }
    .toast > app-icon {
      margin-top: 1px;
      color: var(--rose-accent);
    }
    .toast--error {
      border-left-color: var(--danger);
    }
    .toast--error > app-icon {
      color: var(--danger);
    }
    .toast.is-leaving {
      animation: toast-out 0.25s var(--ease) forwards;
    }
    span {
      flex: 1;
    }
    button {
      color: var(--ink-muted);
      transition: color 0.25s var(--ease);
    }
    button:hover {
      color: var(--charcoal);
    }
    @keyframes toast-in {
      from {
        opacity: 0;
        transform: translateY(8px);
      }
    }
    @keyframes toast-out {
      to {
        opacity: 0;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastOutlet {
  protected readonly toasts = inject(ToastService);
  private readonly document = inject(DOCUMENT);
  private readonly stack = viewChild.required<ElementRef<HTMLElement>>('stack');
  private shownAbove: Element | null = null;

  constructor() {
    effect(() => {
      if (this.toasts.toasts().length) this.raise();
    });
  }

  /** Popovers and dialogs stack in the order they were opened: reopen above a newer dialog. */
  private raise(): void {
    const el = this.stack().nativeElement;
    if (!el.showPopover) return;
    const modal = this.document.querySelector('dialog:modal');
    const open = el.matches(':popover-open');
    if (open && modal === this.shownAbove) return;
    if (open) el.hidePopover();
    el.showPopover();
    this.shownAbove = modal;
  }
}
