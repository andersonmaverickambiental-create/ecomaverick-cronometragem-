const CACHE_PREFIX =
  "ecomaverick-5.0-" + self.registration.scope + "-";

const CACHE_NAME = CACHE_PREFIX + "1";

const INDEX_URL =
  new URL("./index.html", self.registration.scope).href;

const ROOT_URL = self.registration.scope;

const MANIFEST_URL =
  new URL("./manifest.json", self.registration.scope).href;

const FILES = [
  INDEX_URL,
  MANIFEST_URL
];

/* INSTALAÇÃO */

self.addEventListener("install", event => {

  event.waitUntil(
    (async () => {

      const cache = await caches.open(CACHE_NAME);

      await cache.addAll(
        FILES.map(url =>
          new Request(url, { cache: "reload" })
        )
      );

      await self.skipWaiting();

    })()
  );

});

/* ATIVAÇÃO E LIMPEZA DOS CACHES ANTIGOS DA VERSÃO 5.0 */

self.addEventListener("activate", event => {

  event.waitUntil(
    (async () => {

      const keys = await caches.keys();

      await Promise.all(
        keys
          .filter(key =>
            key.startsWith(CACHE_PREFIX) &&
            key !== CACHE_NAME
          )
          .map(key => caches.delete(key))
      );

      await self.clients.claim();

    })()
  );

});

/* FUNCIONAMENTO ON-LINE E OFF-LINE */

self.addEventListener("fetch", event => {

  if (event.request.method !== "GET") return;

  const url = new URL(event.request.url);

  if (url.origin !== self.location.origin) return;

  const isIndex =
    url.href === ROOT_URL ||
    url.href === INDEX_URL;

  const isManifest =
    url.href === MANIFEST_URL;

  if (!isIndex && !isManifest) return;

  event.respondWith(

    (async () => {

      const cache = await caches.open(CACHE_NAME);

      const cacheKey =
        isIndex ? INDEX_URL : MANIFEST_URL;

      try {

        const resposta = await fetch(
          event.request,
          { cache: "no-store" }
        );

        if (resposta.ok) {

          try {

            await cache.put(
              cacheKey,
              resposta.clone()
            );

          } catch (erroCache) {

            console.warn(
              "Não foi possível atualizar o cache:",
              erroCache
            );

          }

        }

        return resposta;

      } catch (erroRede) {

        const arquivoSalvo =
          await cache.match(cacheKey);

        if (arquivoSalvo) {

          return arquivoSalvo;

        }

        return new Response(
          "Ecomaverick 5.0 — Arquivo indisponível sem conexão.",
          {
            status: 503,
            headers: {
              "Content-Type": "text/plain; charset=UTF-8"
            }
          }
        );

      }

    })()

  );

});
