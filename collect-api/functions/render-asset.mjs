// A narrow, read-only proxy for browsers whose WebView cannot decode the
// Brotli-compressed engine assets served by assets2.lxns.net (observed in
// QQ's Android WebView). Netlify's Node fetch decompresses upstream, and the
// returned Response deliberately has no Content-Encoding / Content-Length.
const TARGET_HOST = "assets2.lxns.net";
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,HEAD,OPTIONS",
  "Access-Control-Allow-Headers": "*",
  "Access-Control-Expose-Headers": "Content-Type,Content-Length",
  "Cross-Origin-Resource-Policy": "cross-origin",
  "X-Content-Type-Options": "nosniff",
};

function message(status, text) {
  return new Response(text, {
    status,
    headers: { ...CORS, "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export default async function renderAsset(request) {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method !== "GET" && request.method !== "HEAD")
    return message(405, "Only GET and HEAD are supported");
  const raw = new URL(request.url).searchParams.get("url");
  let target;
  try {
    target = new URL(raw ?? "");
  } catch {
    return message(400, "Missing or invalid url");
  }
  if (target.protocol !== "https:" || target.hostname !== TARGET_HOST || target.username || target.password)
    return message(403, "Only assets2.lxns.net is allowed");

  const stop = new AbortController();
  const timer = setTimeout(() => stop.abort(), 45000);
  try {
    const upstream = await fetch(target, { signal: stop.signal, headers: { accept: "*/*" } });
    if (!upstream.ok) return message(upstream.status, `Upstream returned ${upstream.status}`);
    const headers = new Headers(CORS);
    const type = upstream.headers.get("content-type");
    if (type) headers.set("Content-Type", type);
    // Upstream immutable asset content: let WebView and intermediary caches reuse it.
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    headers.set("Cache-Tag", "render-asset");
    if (request.method === "HEAD") return new Response(null, { status: upstream.status, headers });
    // Node's fetch has already decoded br/gzip. Never copy the upstream
    // Content-Encoding or compressed Content-Length onto this decoded stream.
    return new Response(upstream.body, { status: upstream.status, headers });
  } catch (error) {
    console.warn("[render-asset]", String(error));
    return message(502, "Asset upstream unavailable");
  } finally {
    clearTimeout(timer);
  }
}

export const config = { path: "/api/render-asset" };
