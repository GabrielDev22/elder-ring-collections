import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';

export const SITE_NAME = 'Códice Sinluz';

@Injectable({ providedIn: 'root' })
export class PageMeta {
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);

  set(title: string | null, description?: string | null): void {
    this.title.setTitle(title ? `${title} · ${SITE_NAME}` : `${SITE_NAME} · Compendio de las Tierras Intermedias`);
    const text =
      description?.slice(0, 180) ??
      'Compendio sombrío de jefes, armas, hechizos, lugares y reliquias de las Tierras Intermedias.';
    this.meta.updateTag({ name: 'description', content: text });
    this.meta.updateTag({ property: 'og:title', content: title ?? SITE_NAME });
    this.meta.updateTag({ property: 'og:description', content: text });
  }
}
