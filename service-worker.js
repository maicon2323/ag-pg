
const CACHE_NAME = "conversor-posto-v1";

const ARQUIVOS = [
    "./",
    "./manifest.json",
    "./icon.svg",
    "./Projeto%20Padr%C3%A3o/html/convert.html",
    "./Projeto%20Padr%C3%A3o/css/convert.css",
    "./Projeto%20Padr%C3%A3o/js/convert.js"
];

// Instala e guarda os arquivos principais.
self.addEventListener("install", event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => cache.addAll(ARQUIVOS))
            .then(() => self.skipWaiting())
    );
});

// Ativa a nova versão e remove caches antigos.
self.addEventListener("activate", event => {
    event.waitUntil(
        caches.keys().then(chaves => {
            return Promise.all(
                chaves
                    .filter(chave => chave !== CACHE_NAME)
                    .map(chave => caches.delete(chave))
            );
        }).then(() => self.clients.claim())
    );
});

// Catálogo: tenta buscar a versão atual na internet.
// Se estiver offline, usa a última cópia salva.
self.addEventListener("fetch", event => {
    const url = new URL(event.request.url);

    if (event.request.method !== "GET" || url.origin !== self.location.origin) {
        return;
    }

    if (url.pathname.endsWith("/catalogo.json")) {
        event.respondWith(
            fetch(event.request, { cache: "no-store" })
                .then(resposta => {
                    if (resposta.ok) {
                        const copia = resposta.clone();

                        caches.open(CACHE_NAME).then(cache => {
                            cache.put(event.request, copia);
                        });
                    }

                    return resposta;
                })
                .catch(async () => {
                    const copia = await caches.match(event.request);

                    return copia || new Response(
                        "Catálogo indisponível.",
                        { status: 503 }
                    );
                })
        );

        return;
    }

    // Outros arquivos: usa o cache e busca na rede se necessário.
    event.respondWith(
        caches.match(event.request).then(copia => {
            return copia || fetch(event.request);
        })
    );
});
