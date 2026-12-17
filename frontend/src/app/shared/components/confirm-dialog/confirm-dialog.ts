import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  inject,
  viewChild,
} from '@angular/core';

import { ConfirmService } from '../../../core/services/confirm.service';

@Component({
  selector: 'app-confirm-dialog',
  template: `
    <dialog #dialog (cancel)="$event.preventDefault(); confirm.close(false)" aria-labelledby="confirm-title">
      @if (confirm.pending(); as req) {
        <h2 id="confirm-title">{{ req.title }}</h2>
        <p>{{ req.message }}</p>
        <div class="actions">
          <button type="button" class="btn btn--outline btn--sm" (click)="confirm.close(false)">
            {{ req.cancelText ?? 'გაუქმება' }}
          </button>
          <button
            type="button"
            class="btn btn--sm"
            [class.btn--danger]="req.danger"
            (click)="confirm.close(true)"
          >
            {{ req.confirmText ?? 'დადასტურება' }}
          </button>
        </div>
      }
    </dialog>
  `,
  styles: `
    dialog {
      width: min(440px, calc(100vw - 32px));
      padding: var(--space-6);
      border: 0;
      border-top: 3px solid var(--dusty-rose);
      background: var(--white);
      color: var(--charcoal);
      box-shadow: var(--shadow-soft);
    }
    dialog::backdrop {
      background: rgba(37, 33, 36, 0.45);
    }
    h2 {
      font-size: var(--fs-h4);
      margin-bottom: var(--space-3);
    }
    p {
      color: var(--ink-soft);
      font-size: var(--fs-sm);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: var(--space-3);
      margin-top: var(--space-6);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialog {
  protected readonly confirm = inject(ConfirmService);
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const el = this.dialog().nativeElement;
      if (this.confirm.pending() && !el.open) el.showModal();
      if (!this.confirm.pending() && el.open) el.close();
    });
  }
}
