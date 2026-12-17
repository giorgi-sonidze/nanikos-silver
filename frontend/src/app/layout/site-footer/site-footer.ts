import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CONTACT, SOCIAL_LINKS } from '../../core/config/site-content';
import { Icon } from '../../shared/components/icon/icon';
import { Logo } from '../../shared/components/logo/logo';
import { NAV_ITEMS } from '../site-header/site-header';

@Component({
  selector: 'app-site-footer',
  imports: [RouterLink, Logo, Icon],
  templateUrl: './site-footer.html',
  styleUrl: './site-footer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SiteFooter {
  protected readonly nav = NAV_ITEMS;
  protected readonly socials = SOCIAL_LINKS;
  protected readonly contact = CONTACT;
  protected readonly year = new Date().getFullYear();
}
