import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found-page',
  imports: [RouterLink],
  template: `
    <section class="container">
      <p class="code">404</p>
      <h1>გვერდი ვერ მოიძებნა</h1>
      <p>სამწუხაროდ, მოთხოვნილი გვერდი არ არსებობს ან გადატანილია.</p>
      <div class="actions">
        <a routerLink="/" class="btn">მთავარ გვერდზე</a>
        <a routerLink="/catalog" class="btn btn--outline">კატალოგი</a>
      </div>
    </section>
  `,
  styles: `
    section {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-4);
      padding-block: var(--section-y);
      text-align: center;
    }
    .code {
      font-family: var(--font-serif);
      font-style: italic;
      font-size: clamp(4rem, 3rem + 6vw, 8rem);
      line-height: 1;
      color: var(--dusty-rose);
    }
    p:not(.code) {
      color: var(--ink-soft);
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      justify-content: center;
      gap: var(--space-3);
      margin-top: var(--space-4);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NotFoundPage {}
