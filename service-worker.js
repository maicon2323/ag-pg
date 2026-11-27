
const CACHE_NAME = "conversor-posto-v2";

const ARQUIVOS = [
    "./",
    "./index.html",
    "./manifest.json",
    "./icon.svg",
    "./Projeto%20Padr%C3%A3o/html/convert.html",
    "./Projeto%20Padr%C3%A3o/css/convert.css",
    "./Projeto%20Padr%C3%A3o/js/convert.js",
    "./Projeto%20Padr%C3%A3o/dados/catalogo.json"
];

self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(ARQUIVOS))
            .then(() => self.skipWaiting())
    );
});

self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys()
            .then(chaves => Promise.all(
                chaves
                    .filter(chave => chave !== CACHE_NAME)
                    .map(chave => caches.delete(chave))
            ))
            .then(() => self.clients.claim())
    );
});

self.addEventListener("fetch", event => {
    const url = new URL(event.request.url);

    if (
        event.request.method !== "GET" ||
        url.origin !== self.location.origin
    ) {
        return;
    }

    if (url.pathname.endsWith("/catalogo.json")) {
        event.respondWith(
            fetch(event.request, { cache: "no-store" })
                .then(resposta => {
                    if (resposta.ok) {
                        const copia = resposta.clone();

                        caches.open(CACHE_NAME)
                            .then(cache => cache.put(event.request, copia));
                    }

                    return resposta;
                })
                .catch(async () => {
                    return await caches.match(event.request) ||
                        new Response("Catálogo indisponível.", {
                            status: 503
                        });
                })
        );

        return;
    }

    event.respondWith(
        caches.match(event.request)
            .then(copia => copia || fetch(event.request))
    );
});
