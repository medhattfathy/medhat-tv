/**
 * Medhat TV — Free Cloudflare Worker HTTPS HLS Proxy
 * Converts http:// .m3u8 playlists & video segments (.ts/.m4s/.key) to HTTPS with CORS=*
 * so http-only live TV streams play cleanly in Chrome, Edge, Safari & LG Smart TV browsers.
 *
 * Deploy free (100,000 req/day) at https://dash.cloudflare.com -> Workers & Pages -> Create Worker
 * Paste this file, click Deploy, then paste your Worker URL (e.g. https://medhat-proxy.YOU.workers.dev/?url=)
 * into Medhat TV -> الإعدادات -> HTTPS Proxy!
 */

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
  'Access-Control-Allow-Headers': '*',
  'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Content-Type',
};

function isBlockedHost(hostname) {
  const h = hostname.toLowerCase();
  if (h === 'localhost' || h.endsWith('.local')) return true;
  // Block private IPv4 ranges to prevent SSRF
  const m = h.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (m) {
    const [a, b] = [Number(m[1]), Number(m[2])];
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
}

function rewriteManifest(manifestText, baseUrl, workerOrigin) {
  const toProxy = (raw) => {
    try {
      const abs = new URL(raw.trim(), baseUrl).href;
      return `${workerOrigin}/?url=${encodeURIComponent(abs)}`;
    } catch {
      return raw;
    }
  };

  return manifestText
    .split(/\r?\n/)
    .map((line) => {
      const trimmed = line.trim();
      if (!trimmed) return line;
      if (trimmed.startsWith('#')) {
        // Rewrite URI="..." inside tags like #EXT-X-KEY, #EXT-X-MAP, #EXT-X-MEDIA
        return line.replace(/URI="([^"]+)"/gi, (_, uri) => `URI="${toProxy(uri)}"`);
      }
      return toProxy(trimmed);
    })
    .join('\n');
}

export default {
  async fetch(request) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    const reqUrl = new URL(request.url);
    const target = reqUrl.searchParams.get('url');
    if (!target) {
      return new Response('Medhat TV HTTPS HLS Proxy is running. Pass ?url=http://...', {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    let targetUrl;
    try {
      targetUrl = new URL(target);
    } catch {
      return new Response('Invalid target URL', { status: 400, headers: CORS_HEADERS });
    }

    if (!['http:', 'https:'].includes(targetUrl.protocol) || isBlockedHost(targetUrl.hostname)) {
      return new Response('Forbidden target URL', { status: 403, headers: CORS_HEADERS });
    }

    const forwardHeaders = new Headers({
      'User-Agent': request.headers.get('User-Agent') || 'Mozilla/5.0',
      Accept: '*/*',
    });
    const range = request.headers.get('Range');
    if (range) forwardHeaders.set('Range', range);

    let upstream;
    try {
      upstream = await fetch(targetUrl.href, {
        method: request.method === 'HEAD' ? 'HEAD' : 'GET',
        headers: forwardHeaders,
        redirect: 'follow',
      });
    } catch (err) {
      return new Response(`Upstream fetch failed: ${err.message}`, {
        status: 502,
        headers: CORS_HEADERS,
      });
    }

    const contentType = (upstream.headers.get('Content-Type') || '').toLowerCase();
    const finalUrl = upstream.url || targetUrl.href;
    const isManifest =
      /\.m3u8(\?|$|#)/i.test(finalUrl) ||
      contentType.includes('mpegurl') ||
      contentType.includes('vnd.apple.mpegurl');

    if (isManifest && request.method !== 'HEAD') {
      const text = await upstream.text();
      const rewritten = rewriteManifest(text, finalUrl, reqUrl.origin);
      return new Response(rewritten, {
        status: upstream.status,
        headers: {
          ...CORS_HEADERS,
          'Content-Type': 'application/vnd.apple.mpegurl; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }

    const outHeaders = new Headers(CORS_HEADERS);
    for (const h of ['Content-Type', 'Content-Length', 'Content-Range', 'Accept-Ranges', 'Cache-Control']) {
      const v = upstream.headers.get(h);
      if (v) outHeaders.set(h, v);
    }

    return new Response(upstream.body, {
      status: upstream.status,
      headers: outHeaders,
    });
  },
};
