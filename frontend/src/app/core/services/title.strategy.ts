import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';

const BRAND = "Naniko's Silver";

@Injectable()
export class BrandTitleStrategy extends TitleStrategy {
  private readonly title = inject(Title);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    const page = this.buildTitle(snapshot);
    this.title.setTitle(page ? `${page} — ${BRAND}` : `${BRAND} — ვერცხლის სამკაულები`);
  }

  /** For pages whose title depends on loaded data (e.g. product name). */
  setPageTitle(page: string): void {
    this.title.setTitle(`${page} — ${BRAND}`);
  }
}
