import { Directive, ElementRef, OnDestroy, OnInit, inject, input } from '@angular/core';

/** Delay between elements that come into view at the same moment. */
const STAGGER_MS = 80;
const MAX_STAGGER_STEPS = 5;

let observer: IntersectionObserver | null = null;

/** One observer for the whole app. An element is released as soon as it has been revealed. */
function sharedObserver(): IntersectionObserver {
  observer ??= new IntersectionObserver(
    (entries, self) => {
      entries
        .filter((e) => e.isIntersecting)
        .forEach(({ target }, i) => {
          const delay = Math.min(i, MAX_STAGGER_STEPS) * STAGGER_MS;
          (target as HTMLElement).style.setProperty('--reveal-delay', `${delay}ms`);
          target.classList.add('is-revealed');
          self.unobserve(target);
        });
    },
    // The top edge is extended so that content skipped by a fast jump counts as seen.
    { rootMargin: '100000px 0px -8% 0px' },
  );
  return observer;
}

/**
 * Fades an element in, once, when it scrolls into view. `appReveal="children"` fades in
 * its direct children one after another instead. The motion itself is in styles/_motion.scss.
 */
@Directive({ selector: '[appReveal]' })
export class Reveal implements OnInit, OnDestroy {
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  readonly appReveal = input<'' | 'children'>('');

  ngOnInit(): void {
    // Without the class the content is simply visible.
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.el.classList.add(this.appReveal() === 'children' ? 'reveal-children' : 'reveal');
    sharedObserver().observe(this.el);
  }

  ngOnDestroy(): void {
    observer?.unobserve(this.el);
  }
}
