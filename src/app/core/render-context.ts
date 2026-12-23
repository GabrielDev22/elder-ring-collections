/**
 * Data the Express server hands to Angular for each server-side render (REQUEST_CONTEXT).
 */
export interface RenderContext {
  /** Token bound to the visitor's HttpOnly session; the app sends it with every /api call. */
  clientToken: string;
}

/**
 * index.html declares `ngCspNonce="ER_NONCE_PLACEHOLDER"`, so the build and SSR stamp this value
 * on every inline <script>/<style>. The server swaps it for a fresh random nonce per response.
 */
export const NONCE_PLACEHOLDER = 'ER_NONCE_PLACEHOLDER';
