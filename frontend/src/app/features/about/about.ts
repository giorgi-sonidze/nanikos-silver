import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

import { IMAGES } from '../../core/config/site-content';
import { Icon } from '../../shared/components/icon/icon';

/**
 * Brand story page.
 * NOTE: the copy below is placeholder brand-voice text (no invented dates,
 * names or facts). Replace it with Naniko's Silver's real story.
 */
@Component({
  selector: 'app-about-page',
  imports: [RouterLink, Icon],
  templateUrl: './about.html',
  styleUrl: './about.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AboutPage {
  protected readonly images = IMAGES;
  protected readonly values = [
    {
      title: 'სინაზე',
      text: 'ვქმნით და ვარჩევთ სამკაულებს, რომლებიც ქალის ბუნებრივ სილამაზეს უსვამს ხაზს და არა ჩრდილავს.',
    },
    {
      title: 'ხარისხი',
      text: 'ყურადღებას ვაქცევთ თითოეულ დეტალს — ფორმიდან დასრულებამდე, რათა სამკაული დიდხანს გემსახუროს.',
    },
    {
      title: 'სიახლოვე',
      text: 'ყოველ მომხმარებელს პირადად ვესაუბრებით და ვეხმარებით იპოვოს ის, რაც ნამდვილად მოეწონება.',
    },
  ];
}
