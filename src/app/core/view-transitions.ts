import { DOCUMENT, inject } from '@angular/core';
import { ActivatedRouteSnapshot, ViewTransitionInfo } from '@angular/router';

const MORPH_CLASS = 'vt-art';
/** Attribute that marks the hero artwork of a detail page (the morph destination). */
export const MORPH_TARGET_ATTR = 'data-morph-target';

function leafPath(snapshot: ActivatedRouteSnapshot): string {
  let leaf = snapshot;
  while (leaf.firstChild) leaf = leaf.firstChild;
  return leaf.pathFromRoot.flatMap((route) => route.url.map((segment) => segment.path)).join('/');
}

function clearMarks(document: Document): void {
  document.querySelectorAll(`.${MORPH_CLASS}`).forEach((element) => element.classList.remove(MORPH_CLASS));
}

/**
 * Marks the artwork that was clicked so it morphs into the next page's hero image.
 * Only one element may carry the transition name at a time.
 */
export function markMorphSource(element: Element | null | undefined): void {
  if (!element) return;
  clearMarks(element.ownerDocument);
  element.classList.add(MORPH_CLASS);
}

export function onViewTransitionCreated({ transition, from, to }: ViewTransitionInfo): void {
  const document = inject(DOCUMENT);
  const reducedMotion = document.defaultView?.matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Same page with other query params (filters, search): no page transition.
  if (reducedMotion || leafPath(from) === leafPath(to)) {
    transition.skipTransition();
    clearMarks(document);
    return;
  }
  // Once the new page is in the DOM, move the name to its hero (and only there).
  transition.updateCallbackDone
    .then(() => {
      clearMarks(document);
      document.querySelector(`[${MORPH_TARGET_ATTR}]`)?.classList.add(MORPH_CLASS);
    })
    .catch(() => undefined);
  transition.finished.finally(() => clearMarks(document)).catch(() => undefined);
}
