/* 台帳の「公開」ボタンからだけ呼ばれる入口。合言葉（PUBLISH_KEY）が合わなければ何もしない
 *  {action:'list'}                     … いま置いてある画像のID一覧
 *  {action:'img', id, type, b64}       … 画像を1枚置く
 *  {action:'feed', view, data}         … ページのデータを置く（前の内容は feed:<view>:prev に残す）
 */
export async function onRequestPost({ request, env }) {
  const key = request.headers.get('x-publish-key') || '';
  if (!env.PUBLISH_KEY || !safeEq(key, env.PUBLISH_KEY)) return json({ error: '合言葉が違います' }, 403);
  let b; try { b = await request.json(); } catch (e) { return json({ error: '中身が読めません' }, 400); }
  const kv = env.OZU_SITE;
  if (b.action === 'list') {
    const ids = []; let cursor;
    do { const r = await kv.list({ prefix: 'img:', cursor }); r.keys.forEach(k => ids.push(k.name.slice(4))); cursor = r.list_complete ? null : r.cursor; } while (cursor);
    return json({ ok: true, ids });
  }
  if (b.action === 'img') {
    if (!/^[A-Za-z0-9_-]{10,100}$/.test(b.id || '') || !b.b64) return json({ error: '画像の指定が正しくありません' }, 400);
    const bin = Uint8Array.from(atob(b.b64), c => c.charCodeAt(0));
    await kv.put('img:' + b.id, bin, { metadata: { type: /^image\//.test(b.type || '') ? b.type : 'image/jpeg' } });
    return json({ ok: true });
  }
  if (b.action === 'feed') {
    if (!/^(discover|guide|machibito)$/.test(b.view || '') || !b.data) return json({ error: 'データの指定が正しくありません' }, 400);
    const prev = await kv.get('feed:' + b.view);
    if (prev) await kv.put('feed:' + b.view + ':prev', prev);
    const data = b.data; data.publishedAt = new Date().toISOString();
    await kv.put('feed:' + b.view, JSON.stringify(data));
    return json({ ok: true });
  }
  return json({ error: 'action が正しくありません' }, 400);
}
function safeEq(a, b) { if (a.length !== b.length) return false; let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i); return r === 0; }
function json(o, status) { return new Response(JSON.stringify(o), { status: status || 200, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } }); }
