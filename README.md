# Códice Sinluz

Compendio de Elden Ring (jefes, criaturas, armas, escudos, armaduras, munición, cenizas de guerra,
hechicerías, encantamientos, cenizas de espíritu, lugares, personajes, clases, objetos y talismanes)
construido con Angular 22 + SSR y un servidor Express propio que es el único que habla con la
[Elden Ring Fan API](https://docs.eldenring.fanapis.com/docs).

## Puesta en marcha

```bash
npm install
npm start                      # desarrollo en http://localhost:4200 (SSR + recarga en caliente)

npm run build                  # compilación de producción en dist/
npm run serve:ssr:elder-ring-ia   # sirve la compilación en http://localhost:4000

npm test                       # tests de la aplicación Angular (Vitest + jsdom)
npm run test:server            # tests del servidor: sesión, guardas, normalización de datos
```

## Cómo está organizado

```
Navegador ──► Servidor propio (Express)  ──►  Elden Ring Fan API
              ├─ páginas renderizadas en el servidor (SSR)
              ├─ /api/...   datos ya limpios, solo para la propia página
              └─ /arte/...  imágenes servidas desde nuestro dominio
```

| Carpeta | Contenido |
| --- | --- |
| `src/server/catalog` | Descarga de la API (`upstream.ts`), limpieza de datos (`normalize.ts`), caché (`store.ts`) y textos en español para la interfaz (`present.ts`, `service.ts`). |
| `src/server/security` | Cabeceras (CSP con nonce), sesión firmada, guardas de `/api` y `/arte`, límites de peticiones. |
| `src/server/routes` | `/api` (BFF) y `/arte` (proxy de imágenes). |
| `src/app/core` | Modelos, categorías, acceso a datos (servidor/navegador), resolvers. |
| `src/app/features` | Páginas: inicio, categoría, detalle, búsqueda, 404. |
| `src/app/layout`, `src/app/shared` | Cabecera, pie, buscador (Ctrl+K), fondo animado, tarjetas, iconos. |
| `src/styles` | Tokens de diseño, base, componentes, marcos de ilustraciones y animaciones. |

**Secciones con página de detalle** (mucho contenido): jefes, criaturas, armas, escudos, armaduras,
hechicerías, encantamientos, lugares y clases. El resto (munición, cenizas de guerra, cenizas de
espíritu, personajes, objetos y talismanes) muestra toda su información en tarjetas que se voltean.

## Seguridad: qué se puede y qué no se puede hacer desde la consola (F12)

| Capa | Qué impide |
| --- | --- |
| **BFF**: solo el servidor conoce la dirección de la API | La dirección no aparece en el HTML, en el JavaScript ni en las peticiones que se ven en la pestaña Red. |
| **CSP estricta** (`connect-src 'self'`, `img-src 'self'`, scripts solo con nonce) | Desde la consola de la página, `fetch`, `XMLHttpRequest` o `<img>` hacia la API original, o cargar scripts de otros dominios (axios, etc.), quedan bloqueados por el navegador. |
| **Sesión firmada** (cookie `HttpOnly`, `SameSite=Strict`, `__Host-` en HTTPS) **+ token de página** | `document.cookie` no la ve; copiar una URL de `/api` en otra pestaña, en Postman o en curl devuelve 404/401/403. |
| **Fetch Metadata** (`Sec-Fetch-*`) | `/api` y `/arte` solo responden a peticiones hechas por la propia página; abrirlas en la barra de direcciones o desde otro sitio da 404. |
| **Límite por IP** | 120 peticiones/min a `/api`, 150 páginas/min, 900 imágenes/min (configurable). |
| **Proxy de imágenes seguro** | Solo descarga URLs que vienen del catálogo (no de la petición), de un único host, por HTTPS, sin redirecciones, con tipo verificado por sus bytes y tamaño máximo. |
| **Primera carga sin peticiones** | Los datos de la primera página llegan dentro del HTML renderizado en el servidor. |

**Límites honestos**: lo que se muestra en pantalla siempre puede copiarse, y alguien con la
página abierta puede repetir desde su consola las mismas llamadas a `/api` que hace la propia
página. Además la Fan API es pública: quien ya conozca su dirección puede consultarla fuera de este
sitio. Lo que se protege es que este sitio no la revele, que su consola no sirva para llamarla y
que nuestro `/api` no se pueda usar fuera de la página (y no sin límite).

## Variables de entorno

| Variable | Por defecto | Uso |
| --- | --- | --- |
| `PORT` | `4000` | Puerto del servidor. |
| `ER_SESSION_SECRET` | aleatorio | Clave para firmar sesiones (mín. 32 caracteres). **Definirla en producción**; si no, las sesiones caducan en cada reinicio. |
| `ER_SESSION_TTL_MINUTES` | `240` | Duración de la sesión (se renueva sola con el uso). |
| `NG_ALLOWED_HOSTS` | — | Dominios que puede servir el SSR, separados por comas (p. ej. `codice.midominio.com`). Sin esto, Angular responde 400 a dominios desconocidos. `localhost` ya está permitido en `angular.json`. |
| `TRUST_PROXY` | sin definir | Solo detrás de un proxy/balanceador (p. ej. `1` o `loopback`), para detectar HTTPS y la IP real. **No definirla si no hay proxy**: permitiría falsear la IP. |
| `ER_API_BASE` | `https://eldenring.fanapis.com/api` | Dirección de la API original. |
| `ER_CACHE_TTL_HOURS` | `12` | Cada cuánto se refresca el catálogo (se sirve el anterior mientras tanto). |
| `ER_RATE_API` / `ER_RATE_PAGES` / `ER_RATE_MEDIA` | `120` / `150` / `900` | Peticiones por minuto e IP. |
| `ER_MEDIA_CACHE_MB` | `96` | Memoria máxima para la caché de imágenes. |

En producción sirve el sitio por **HTTPS** (la cookie pasa a `__Host-er_sid` con `Secure`, y se
activan HSTS y `upgrade-insecure-requests`).

## Datos

- Fuente: comunidad de la Elden Ring Fan API. Los textos del juego (nombres, descripciones) están en
  inglés; la interfaz está en español.
- Al cargar se limpian los datos: restos de HTML, números como `"25,376"` o `"≈4372"`, erratas en
  regiones, listas de lugares mal separadas y registros repetidos con otro id.
- Proyecto de fans sin afiliación con FromSoftware ni Bandai Namco.
