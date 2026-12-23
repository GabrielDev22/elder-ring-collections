import { ChangeDetectionStrategy, Component, RESPONSE_INIT, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PageMeta } from '../../core/page-meta';
import { SearchPalette } from '../../core/search-palette';
import { EmptyState } from '../../shared/empty-state';

@Component({
  selector: 'er-not-found-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, EmptyState],
  template: `
    <er-empty-state
      [level]="1"
      icon="map"
      heading="Este camino se pierde en la niebla"
      text="La página que buscas no existe o fue sepultada bajo las raíces del árbol. Regresa a la luz de la gracia."
    >
      <a class="btn btn--solid" routerLink="/">Volver al inicio</a>
      <button type="button" class="btn" (click)="palette.open()">Buscar en el códice</button>
    </er-empty-state>
  `,
  styles: `
    :host {
      display: block;
      padding-top: clamp(2rem, 8vh, 5rem);
    }
  `,
})
export class NotFoundPage {
  protected readonly palette = inject(SearchPalette);

  constructor() {
    const responseInit = inject(RESPONSE_INIT, { optional: true });
    if (responseInit) responseInit.status = 404;
    inject(PageMeta).set('Página no encontrada');
  }
}
