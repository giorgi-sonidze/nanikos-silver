import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, RouterStateSnapshot, TitleStrategy } from '@angular/router';

const BRAND = "Naniko's Silver";

@Injectable()
export class BrandTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  /** The one in index.html, for pages without their own. */
  private readonly defaultDescription =
    this.meta.getTag('name="description"')?.content ?? '';

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const page = this.buildTitle(snapshot);
    this.title.setTitle(page ? `${page} — ${BRAND}` : `${BRAND} — ვერცხლის სამკაულები`);

    let route: ActivatedRouteSnapshot = snapshot.root;
    while (route.firstChild) route = route.firstChild;
    const description: string = route.data['description'] ?? this.defaultDescription;
    this.meta.updateTag({ name: 'description', content: description });
  }

  /** For pages whose title depends on loaded data (e.g. product name). */
  setPageTitle(page: string): void {
    this.title.setTitle(`${page} — ${BRAND}`);
  }
}
