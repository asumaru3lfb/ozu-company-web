/**
 * ディスカバー大洲（きょうの大洲・この先2週間・カレンダー）への自動掲載（台帳の Code.gs に足す部分）
 *
 * guide-feed.gs と同じく、既存の doGet に「?view=events」の分かれ道を1本足します。
 *
 * 足し方
 *  1. Code.gs の一番下に、この下の eventsFeed_ 関数をそのまま貼る
 *  2. 既存の doGet(e) の最初の行（guide の行の下）に、次の1行を足す
 *       if (e && e.parameter && e.parameter.view === 'events') return eventsFeed_();
 *  3. 保存 → デプロイ → デプロイを管理 → 鉛筆 → バージョン：新バージョン → デプロイ
 *     （URLは変わりません。LINEの受信口もそのまま動きます）
 *
 * 決めごと
 *  - 「掲載しない」（Z列）にチェックがある行は載せない。それ以外は全部載せる
 *  - 終わった行事（終了日が今日より前）と、60日より先に始まる行事は送らない（ページで使わないため）
 *  - 主催・問い合わせ、メモ、裏取りなど内部の列は外に出さない
 *  - 元URLは http で始まり、Googleドライブ以外のものだけ使う（「受信箱#番号」や内部ファイルは出さない）
 *  - 行の削除・書き込みはしない（読むだけ）
 */
function eventsFeed_() {
  var sh = SpreadsheetApp.getActive().getSheetByName('イベント');
  var rows = sh.getDataRange().getValues();
  var head = rows.shift();
  var col = function (name) { return head.indexOf(name); };
  var C = {
    id: col('ID'), name: col('イベント名'), start: col('開始日時'), end: col('終了日時'), loc: col('場所'),
    price: col('料金'), body: col('内容'), src: col('元URL'), hide: col('掲載しない')
  };
  var tz = 'Asia/Tokyo';
  var day = function (v) {
    if (v instanceof Date) return Utilities.formatDate(v, tz, 'yyyy-MM-dd');
    var m = String(v || '').match(/(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/);
    return m ? m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2) : '';
  };
  var hm = function (v) {
    if (v instanceof Date) { var s = Utilities.formatDate(v, tz, 'H:mm'); return s === '0:00' ? '' : s; }
    var m = String(v || '').match(/\s(\d{1,2}:\d{2})/);
    return m && m[1] !== '0:00' ? m[1] : '';
  };
  var txt = function (v) { return String(v == null ? '' : v).trim(); };
  var today = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
  var until = Utilities.formatDate(new Date(Date.now() + 60 * 864e5), tz, 'yyyy-MM-dd');
  var events = [];
  rows.forEach(function (r) {
    if (C.hide >= 0 && r[C.hide] === true) return;
    var title = txt(r[C.name]), start = day(r[C.start]);
    if (!title || !start) return;
    var end = day(r[C.end]) || start;
    if (end < start) end = start;
    if (end < today || start > until) return;
    var t1 = hm(r[C.start]), t2 = hm(r[C.end]);
    var src = txt(r[C.src]).split(/\s+/).filter(function (s) {
      return /^https?:\/\//.test(s) && !/drive\.google\.com|docs\.google\.com/.test(s);
    })[0] || '';
    var note = txt(r[C.body]).replace(/\s+/g, ' ');
    if (note.length > 90) note = note.slice(0, 88) + '…';
    events.push({
      id: txt(r[C.id]), title: title, start: start, end: end,
      time: t1 ? t1 + (t2 && t2 !== t1 ? '〜' + t2 : '〜') : '',
      place: txt(r[C.loc]).replace(/【要確認[^】]*】/g, ''),
      note: note, src: src
    });
  });
  events.sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });
  var out = { updated: Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm'), events: events };
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
