import { ChangeDetectionStrategy, Component, input } from '@angular/core';

/**
 * Brand wordmark: black serif "Naniko's Silver" with the dusty-pink bow and
 * pink gemstone. Inline SVG so it stays crisp at every size.
 */
@Component({
  selector: 'app-logo',
  template: `
    <svg
      viewBox="0 0 200 64"
      role="img"
      aria-label="Naniko's Silver"
      [class.is-light]="tone() === 'light'"
    >
      <g class="bow">
        <path class="loop" d="M100 13C92 2.5 79.5 1.5 81.5 9.8 83 16 93 16.5 100 13Z" />
        <path class="loop" d="M100 13C108 2.5 120.5 1.5 118.5 9.8 117 16 107 16.5 100 13Z" />
        <path class="tail" d="M98.6 14.2 91.5 25.5l3.3-.9 2 3 4-13.2Z" />
        <path class="tail" d="M101.4 14.2l7.1 11.3-3.3-.9-2 3-4-13.2Z" />
        <path class="gem" d="M100 9.2l3.4 3.8-3.4 3.8-3.4-3.8Z" />
        <path class="gem-shine" d="M100 9.2l1.4 3.8H96.6Z" />
      </g>
      <text class="word" x="100" y="52" text-anchor="middle" textLength="186" lengthAdjust="spacingAndGlyphs">
        Naniko's Silver
      </text>
    </svg>
  `,
  styles: `
    :host {
      display: inline-block;
      line-height: 0;
    }
    svg {
      width: 100%;
      height: auto;
      overflow: visible;
    }
    .loop {
      fill: var(--dusty-rose);
    }
    .tail {
      fill: #c48d9e;
    }
    .gem {
      fill: var(--rose-accent);
    }
    .gem-shine {
      fill: #e9c3cf;
      opacity: 0.85;
    }
    .word {
      font-family: 'Cormorant Garamond', 'Times New Roman', serif;
      font-size: 30px;
      font-weight: 500;
      letter-spacing: 0.01em;
      fill: var(--charcoal);
    }
    .is-light .word {
      fill: var(--white);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Logo {
  readonly tone = input<'dark' | 'light'>('dark');
}
