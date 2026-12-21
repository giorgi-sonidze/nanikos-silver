import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';

import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { Icon, IconName } from '../../shared/components/icon/icon';
import { Logo } from '../../shared/components/logo/logo';

interface AdminNavItem {
  label: string;
  path: string;
  icon: IconName;
  exact?: boolean;
}

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Logo],
  templateUrl: './admin-layout.html',
  styleUrl: './admin-layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '(document:keydown.escape)': 'navOpen.set(false)' },
})
export class AdminLayout {
  protected readonly auth = inject(AuthService);
  private readonly confirm = inject(ConfirmService);
  private readonly document = inject(DOCUMENT);

  protected readonly mockMode = environment.useMocks;
  protected readonly navOpen = signal(false);
  protected readonly nav: AdminNavItem[] = [
    { label: 'მთავარი პანელი', path: '/admin', icon: 'grid', exact: true },
    { label: 'შეკვეთები', path: '/admin/orders', icon: 'bag' },
    { label: 'პროდუქტები', path: '/admin/products', icon: 'tag' },
    { label: 'კატეგორიები', path: '/admin/categories', icon: 'sparkle' },
  ];

  constructor() {
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => this.navOpen.set(false));

    effect(() => {
      this.document.body.style.overflow = this.navOpen() ? 'hidden' : '';
    });
  }

  protected async logout(): Promise<void> {
    const ok = await this.confirm.ask({
      title: 'გასვლა',
      message: 'ნამდვილად გსურთ ადმინისტრირების პანელიდან გასვლა?',
      confirmText: 'გასვლა',
    });
    if (ok) this.auth.logout();
  }
}
