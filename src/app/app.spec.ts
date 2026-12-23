import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { CatalogApi } from './core/catalog-api';

describe('App', () => {
  beforeEach(async () => {
    // jsdom has no canvas: the ember layer simply stays off, as with reduced motion.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    const api: Partial<CatalogApi> = {
      search: (query: string) => Promise.resolve({ query, total: 0, hits: [] }),
    };
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), { provide: CatalogApi, useValue: api }],
    }).compileComponents();
  });

  afterEach(() => vi.restoreAllMocks());

  it('renders the shell: skip link, header, main landmark and footer', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.skip-link')?.textContent).toContain('Saltar al contenido');
    expect(root.querySelector('er-site-header')?.textContent).toContain('Códice Sinluz');
    expect(root.querySelector('main#contenido')).not.toBeNull();
    expect(root.querySelector('er-site-footer')).not.toBeNull();
  });

  it('never exposes the upstream API address in the rendered page', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).innerHTML).not.toContain('fanapis');
  });
});
