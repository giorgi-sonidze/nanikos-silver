import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { CONTACT, IMAGES, SOCIAL_LINKS } from '../../core/config/site-content';
import { Icon } from '../../shared/components/icon/icon';

/** Contact details come from core/config/site-content.ts (no backend endpoint exists). */
@Component({
  selector: 'app-contact-page',
  imports: [RouterLink, Icon],
  templateUrl: './contact.html',
  styleUrl: './contact.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContactPage {
  protected readonly contact = CONTACT;
  protected readonly socials = SOCIAL_LINKS;
  protected readonly image = IMAGES.contact;
  protected readonly steps = [
    { title: 'აირჩიე', text: 'დაათვალიერე კატალოგი და შეარჩიე სასურველი სამკაული.' },
    { title: 'შეუკვეთე', text: 'დააჭირე „შეუკვეთე“-ს და შეავსე სახელი, ტელეფონი და მისამართი.' },
    { title: 'შევათანხმოთ', text: 'დაგიკავშირდებით და შევათანხმებთ ყველა დეტალს. ონლაინ გადახდა საჭირო არ არის.' },
  ];
}
