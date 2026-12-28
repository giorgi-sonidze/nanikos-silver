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
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';

import { SOCIAL_LINKS } from '../../core/config/site-content';
import { WishlistService } from '../../core/services/wishlist.service';
import { Icon } from '../../shared/components/icon/icon';
import { Logo } from '../../shared/components/logo/logo';

export interface NavItem {
  label: string;
  path: string;
  exact?: boolean;
  /** Set apart from the other links: beside the icons on desktop, in colour in the menu. */
  accent?: boolean;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'მთავარი', path: '/', exact: true },
  { label: 'კატალოგი', path: '/catalog' },
  { label: 'ფასდაკლებები', path: '/sale', accent: true },
  { label: 'ჩვენ შესახებ', path: '/about' },
  { label: 'კონტაქტი', path: '/contact' },
];

@Component({
  selector: 'app-site-header',
  imports: [RouterLink, RouterLinkActive, Logo, Icon],
  templateUrl: './site-header.html',
  styleUrl: './site-header.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(window:scroll)': 'onScroll()',
    '(document:keydown.escape)': 'menuOpen.set(false)',
  },
})
export class SiteHeader {
  private readonly document = inject(DOCUMENT);

  protected readonly nav = NAV_ITEMS;
  // The left side has no room for another link next to the logo at 1024px.
  protected readonly mainNav = NAV_ITEMS.filter((i) => !i.accent);
  protected readonly socials = SOCIAL_LINKS;
  protected readonly saved = inject(WishlistService).count;
  protected readonly menuOpen = signal(false);
  protected readonly scrolled = signal(false);

  constructor() {
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe(() => this.menuOpen.set(false));

    effect(() => {
      this.document.body.style.overflow = this.menuOpen() ? 'hidden' : '';
    });
  }

  protected onScroll(): void {
    const scrolled = (this.document.defaultView?.scrollY ?? 0) > 8;
    if (scrolled !== this.scrolled()) this.scrolled.set(scrolled);
  }

  protected toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }
}
