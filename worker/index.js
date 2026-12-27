// Serves byte ranges of the videos. Static assets always answer with the whole file, and Safari will not play that.
// Only the paths under run_worker_first in wrangler.jsonc come here.
export default {
  async fetch(request, env) {
    const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('Range') ?? '');
    const headers = new Headers(request.headers);
    headers.delete('Range');
    const asset = await env.ASSETS.fetch(new Request(request, { headers }));
    const answer = new Headers(asset.headers);
    answer.set('Accept-Ranges', 'bytes');
    if (request.method !== 'GET' || asset.status !== 200 || !range || !(range[1] || range[2]) || request.headers.has('If-Range')) {
      return new Response(asset.body, { status: asset.status, headers: answer });
    }

    const body = await asset.arrayBuffer();
    const size = body.byteLength;
    // "bytes=-500" asks for the last 500 bytes.
    const start = range[1] ? Number(range[1]) : Math.max(0, size - Number(range[2]));
    const end = range[1] && range[2] ? Math.min(Number(range[2]), size - 1) : size - 1;
    if (start > end || start >= size) {
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${size}` } });
    }
    answer.set('Content-Range', `bytes ${start}-${end}/${size}`);
    answer.set('Content-Length', String(end - start + 1));
    return new Response(body.slice(start, end + 1), { status: 206, headers: answer });
  },
};
