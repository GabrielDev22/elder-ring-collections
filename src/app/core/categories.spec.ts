import { CATEGORIES, categoryMeta, entryLink, isCategorySlug } from './categories';

describe('categories', () => {
  it('lists the fifteen sections with unique slugs', () => {
    const slugs = CATEGORIES.map((c) => c.slug);
    expect(slugs).toHaveLength(15);
    expect(new Set(slugs).size).toBe(15);
  });

  it('gives a detail page only to the content-rich sections', () => {
    const rich = CATEGORIES.filter((c) => c.hasDetail).map((c) => c.slug);
    expect(rich.sort()).toEqual(
      ['armaduras', 'armas', 'clases', 'criaturas', 'encantamientos', 'escudos', 'hechicerias', 'jefes', 'lugares'].sort(),
    );
  });

  it('links rich entries to their own page and thin ones to the card in the list', () => {
    expect(entryLink('jefes', 'abc123def456')).toEqual({ commands: ['/', 'jefes', 'abc123def456'], queryParams: null });
    expect(entryLink('talismanes', 'abc123def456')).toEqual({
      commands: ['/', 'talismanes'],
      queryParams: { foco: 'abc123def456' },
    });
  });

  it('only accepts known slugs', () => {
    expect(isCategorySlug('armas')).toBe(true);
    expect(isCategorySlug('weapons')).toBe(false);
    expect(isCategorySlug('__proto__')).toBe(false);
    expect(categoryMeta('nope')).toBeFalsy();
  });
});
