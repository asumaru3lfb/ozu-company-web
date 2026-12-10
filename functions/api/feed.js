/* サイトが読むデータ。台帳の「公開」ボタンで Cloudflare（KV）に置いた内容を返す */
export async function onRequestGet({ request, env }) {
  const view = new URL(request.url).searchParams.get('view') || '';
  if (!/^(discover|guide|machibito)$/.test(view)) return json({ error: 'view が正しくありません' }, 400);
  const body = await env.OZU_SITE.get('feed:' + view);
  if (!body) return json({ error: 'まだ公開されていません' }, 404);
  return new Response(body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=60', 'access-control-allow-origin': '*' } });
}
function json(o, status) {
  return new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'access-control-allow-origin': '*' } });
}
