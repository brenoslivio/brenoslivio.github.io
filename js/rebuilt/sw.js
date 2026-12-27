// Only /js/rebuilt/ documents are controlled. Never fall back to a deployed
// page or asset if a file is missing from the verified build.
const scope = new URL(self.registration.scope).pathname;
self.addEventListener('install', () => self.skipWaiting());

async function serve(event, url) {
    const { request } = event;
    let path = url.pathname;
    if (!path.startsWith(scope)) {
        // The site also uses root-relative URLs for scripts, styles and media.
        const source = await self.clients.get(event.clientId);
        if (!source) return Response.error();
        const owner = new URL(source.url).pathname;
        if (!owner.startsWith(scope)) return Response.error();
        path = scope + owner.slice(scope.length).split('/')[0] + path;
    }
    if (path.endsWith('/')) path += 'index.html';
    const id = path.slice(scope.length).split('/')[0];
    const response = await caches.match(path, { cacheName: 'rebuild-' + id });
    if (!response) return new Response('Preview closed', { status: 404 });
    const range = request.headers.get('range')?.match(/^bytes=(\d+)-(\d*)$/);
    if (!range) return response;
    const file = await response.blob();
    const start = Number(range[1]);
    const end = Math.min(Number(range[2] || file.size - 1), file.size - 1);
    if (start > end) return new Response(null, { status: 416 });
    return new Response(file.slice(start, end + 1, file.type), {
        status: 206, headers: { 'Content-Range': `bytes ${start}-${end}/${file.size}` }
    });
}

self.addEventListener('fetch', event => {
    const url = new URL(event.request.url);
    if (url.origin !== self.location.origin || url.pathname.startsWith('/rebuild/')) return;
    event.respondWith(serve(event, url));
});
