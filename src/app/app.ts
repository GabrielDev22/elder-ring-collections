import { ChangeDetectionStrategy, Component, DOCUMENT, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Backdrop } from './layout/backdrop';
import { RouteProgress } from './layout/route-progress';
import { SearchPaletteDialog } from './layout/search-palette';
import { SiteFooter } from './layout/site-footer';
import { SiteHeader } from './layout/site-header';

@Component({
  selector: 'app-root',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, Backdrop, RouteProgress, SiteHeader, SiteFooter, SearchPaletteDialog],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly document = inject(DOCUMENT);

  protected skipToContent(): void {
    const main = this.document.getElementById('contenido');
    main?.focus();
    main?.scrollIntoView();
  }
}
