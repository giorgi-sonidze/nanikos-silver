import { ActivatedRouteSnapshot, ViewTransitionInfo } from '@angular/router';

function pathOf(root: ActivatedRouteSnapshot): string {
  const parts: string[] = [];
  for (let r: ActivatedRouteSnapshot | null = root; r; r = r.firstChild) {
    parts.push(...r.url.map((segment) => segment.path));
  }
  return parts.join('/');
}

/**
 * Pages fade into each other; the fade itself is in styles/_motion.scss. It is skipped when
 * only the query changes (catalogue filters and search) and when reduced motion is requested.
 */
export function onPageTransition({ transition, from, to }: ViewTransitionInfo): void {
  if (pathOf(from) === pathOf(to) || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    transition.skipTransition();
    return;
  }

  // During the fade browsers send every click to the root element instead of the page.
  // Such a click ends the fade and is passed on to what the visitor pressed. The second
  // half of a double click is not: it was meant for the previous page.
  const passOn = (event: MouseEvent): void => {
    if (event.target !== document.documentElement || event.detail > 1) return;
    transition.skipTransition();
    void transition.finished.then(() =>
      document
        .elementFromPoint(event.clientX, event.clientY)
        ?.closest<HTMLElement>('a, button')
        ?.click(),
    );
  };
  document.addEventListener('click', passOn);
  void transition.finished.finally(() => document.removeEventListener('click', passOn));
}
