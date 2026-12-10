/* 画像。公開のときに Google ドライブから写したものを返す（/img/<ドライブのファイルID>） */
export async function onRequestGet({ params, env }) {
  const id = String(params.id || '');
  if (!/^[A-Za-z0-9_-]{10,100}$/.test(id)) return new Response('not found', { status: 404 });
  const r = await env.OZU_SITE.getWithMetadata('img:' + id, { type: 'arrayBuffer' });
  if (!r.value) return new Response('not found', { status: 404 });
  return new Response(r.value, { headers: { 'content-type': (r.metadata && r.metadata.type) || 'image/jpeg', 'cache-control': 'public, max-age=31536000, immutable', 'access-control-allow-origin': '*' } });
}
