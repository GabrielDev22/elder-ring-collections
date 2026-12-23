import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CATEGORIES } from '../core/categories';
import { Sigil } from '../shared/sigil';

@Component({
  selector: 'er-site-footer',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterLink, Sigil],
  template: `
    <footer class="ftr container">
      <div class="ornament"><span></span></div>
      <div class="ftr__grid">
        <div class="ftr__about">
          <er-sigil class="ftr__sigil" />
          <p>
            <strong>Códice Sinluz</strong> reúne lo que el viajero encuentra en las Tierras Intermedias:
            enemigos, armas, hechizos, lugares y reliquias.
          </p>
        </div>
        <nav class="ftr__nav" aria-label="Categorías">
          @for (category of categories; track category.slug) {
            <a [routerLink]="['/', category.slug]">{{ category.label }}</a>
          }
        </nav>
      </div>
      <p class="ftr__legal">
        Proyecto de fans sin afiliación con FromSoftware ni Bandai Namco. Elden Ring, sus nombres e
        ilustraciones pertenecen a sus respectivos propietarios. Datos de la comunidad (Elden Ring
        Fan API), servidos a través de este sitio. Textos del juego en inglés.
      </p>
    </footer>
  `,
  styles: `
    :host {
      display: block;
      margin-top: clamp(4rem, 8vw, 7rem);
    }
    .ftr {
      padding-bottom: 2.5rem;
    }
    .ftr__grid {
      display: grid;
      grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
      gap: 2rem 3rem;
      padding-block: 2.25rem 1.75rem;
    }
    .ftr__about {
      display: flex;
      gap: 1rem;
      align-items: flex-start;
      color: var(--text-3);
    }
    .ftr__about strong {
      font-family: var(--font-display);
      font-weight: 600;
      letter-spacing: 0.08em;
      color: var(--gold-2);
    }
    .ftr__sigil {
      font-size: 2.6rem;
      color: var(--gold-3);
      flex: none;
    }
    .ftr__nav {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 0.35rem 1.25rem;
    }
    .ftr__nav a {
      font-size: 1.02rem;
      color: var(--text-3);
    }
    .ftr__nav a:hover {
      color: var(--gold-1);
    }
    .ftr__legal {
      padding-top: 1.25rem;
      border-top: 1px solid var(--line);
      font-size: 0.92rem;
      font-style: italic;
      color: var(--text-4);
    }
    @media (max-width: 760px) {
      .ftr__grid {
        grid-template-columns: 1fr;
      }
    }
  `,
})
export class SiteFooter {
  protected readonly categories = CATEGORIES;
}
