/**
 * まちびとファイルへの自動掲載（台帳の Code.gs に足す部分）
 *
 * 関わり方ガイド（tools/guide-feed.gs）と同じウェブアプリに「?view=machibito」の分かれ道を足します。
 * URLは1つのまま（…/exec）。ガイドは ?view=guide、まちびとは ?view=machibito で読みます。
 *
 * 足し方
 *  1. 台帳は「OZU 555 PROJECT_②まちびと名鑑」（Googleスプレッドシート）。IDは下に設定済み
 *  2. （台帳を替えるときだけ）URLの /d/ と /edit の間の文字列を MEIKAN_ID に入れる
 *  3. Code.gs の一番下に、このファイルの中身をそのまま貼る
 *  4. 既存の doGet(e) の最初の行（guide の行の下）に、次の1行を足す
 *       if (e && e.parameter && e.parameter.view === 'machibito') return machibitoFeed_();
 *  5. 保存 → デプロイ → デプロイを管理 → 鉛筆 → バージョン：新バージョン → デプロイ（URLは変わりません）
 *  6. 動作確認：ウェブアプリのURLの末尾に ?view=machibito を付けてブラウザで開き、人の一覧（JSON）が出ればOK
 *
 * 決めごと
 *  - 載るのは「載せてよい（○）」に ○ がある行だけ（人が付けたものだけ。自動では載せない）
 *  - 「掲載セクション（新）」が空の行は載せない
 *  - 並びは「掲載セクション（新）」の順 → 「並び順」の小さい順
 *  - 「本人に確かめた日」「情報を確かめた日」「写真の出どころ」以外の内部メモ列は外に出さない
 *  - 読むだけ（台帳には書き込まない）
 */
var MEIKAN_ID = '1chc3sZfuEZ7ElHC11i8ckdLy3QOBlJO8BXLZzhU6u-0'; // OZU 555 PROJECT_②まちびと名鑑
var MEIKAN_TAB = 'まちびと名鑑';

function machibitoFeed_() {
  var sh = SpreadsheetApp.openById(MEIKAN_ID).getSheetByName(MEIKAN_TAB);
  var rows = sh.getDataRange().getValues();
  var head = rows.shift().map(function (h) { return String(h).trim(); });
  var col = function (name) { return head.indexOf(name); };
  var C = {
    ok: col('載せてよい（○）'), sec: col('掲載セクション（新）'), area: col('地域'),
    id: col('ID'), name: col('名前'), role: col('役割'), intro: col('紹介'), place: col('場所'),
    photo: col('写真'), credit: col('写真の出どころ'), url: col('紹介記事のリンク'),
    tag: col('札（Uターンなど）'), line: col('カードの一行'), quote: col('見出しの言葉'),
    long: col('詳しい紹介'), hours: col('営業日・営業時間'), closed: col('定休日（曜日）'),
    shop: col('写真はお店（○）'), order: col('並び順'), checked: col('情報を確かめた日')
  };
  var tz = 'Asia/Tokyo';
  var v = function (r, k) {
    if (C[k] < 0) return '';
    var x = r[C[k]];
    if (x instanceof Date) return Utilities.formatDate(x, tz, 'yyyy-MM-dd');
    return String(x == null ? '' : x).trim();
  };
  var on = function (s) { return /^(○|〇|✓|TRUE)$/i.test(s); };
  var SECTIONS = ['店や宿を営む人', 'ものをつくる人', '行事・文化を受け継ぐ人', 'まちを動かす人', '大洲で新しく始めた人'];
  var people = [];
  rows.forEach(function (r, i) {
    if (!on(v(r, 'ok'))) return;
    var sec = v(r, 'sec');
    if (SECTIONS.indexOf(sec) < 0) return;
    var photo = v(r, 'photo');
    people.push({
      id: v(r, 'id') || ('r' + (i + 2)),
      section: sec,
      area: v(r, 'area'),
      name: v(r, 'name'),
      role: v(r, 'role'),
      intro: v(r, 'intro'),
      long: v(r, 'long'),
      quote: v(r, 'quote'),
      line: v(r, 'line'),
      tag: v(r, 'tag'),
      place: v(r, 'place'),
      photo: /^https?:\/\//.test(photo) ? photo : '',
      photoIsShop: on(v(r, 'shop')),
      credit: v(r, 'credit'),
      url: /^https?:\/\//.test(v(r, 'url')) ? v(r, 'url') : '',
      hours: v(r, 'hours'),
      closed: v(r, 'closed').split(/[・,、\s]+/).filter(String),
      checked: v(r, 'checked'),
      order: Number(v(r, 'order')) || 999
    });
  });
  people.sort(function (a, b) {
    return SECTIONS.indexOf(a.section) - SECTIONS.indexOf(b.section) || a.order - b.order;
  });
  var out = { updated: Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd HH:mm'), sections: SECTIONS, people: people };
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
