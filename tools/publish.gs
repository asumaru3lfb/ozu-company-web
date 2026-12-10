/**
 * 台帳 → Cloudflare への「公開」ボタン（Code.gs などとは別のファイルとして追加）
 *
 * しくみ
 *  - 台帳の上のメニュー「サイト公開 → 公開する」を押したときだけ、台帳の内容をサイトに出す
 *  - 画像は Google ドライブから Cloudflare に写す（新しい画像だけ。横1200pxに縮めて）
 *  - サイトは Cloudflare だけを読む。台帳を書き換えても、公開を押すまでサイトは変わらない
 *  - 1件も読めない（シートが消えた・壊れた）ときは公開しない。前の内容が出たまま
 *  - 前回公開した内容は Cloudflare 側に1つ前の版として残る
 *
 * 入れ方（1回だけ）
 *  1. Apps Script の左「ファイル」の＋ → スクリプト → 名前を「publish」にして、このファイルを丸ごと貼る → 保存
 *  2. 左の歯車「プロジェクトの設定」→ いちばん下「スクリプト プロパティ」→ プロパティを追加
 *       プロパティ：PUBLISH_KEY　値：Cloudflare に登録したのと同じ合言葉
 *  3. 台帳を開き直すと、上のメニューに「サイト公開」が出る
 */
var PUB_SITE = 'https://ozu-company.pages.dev';
var PUB_VIEWS = ['discover', 'guide', 'machibito'];
var PUB_LIMIT_MS = 5 * 60 * 1000; /* GAS は1回6分まで。5分で区切る */
var PUB_WIDE_ = false;

function onOpen() {
  SpreadsheetApp.getUi().createMenu('サイト公開')
    .addItem('公開する', '公開する')
    .addItem('公開の状態を見る', '公開の状態を見る')
    .addToUi();
}

function 公開する() {
  var ui = SpreadsheetApp.getUi(), t0 = Date.now();
  var key = PropertiesService.getScriptProperties().getProperty('PUBLISH_KEY');
  if (!key) { ui.alert('合言葉（PUBLISH_KEY）がまだ登録されていません。\nApps Script の「プロジェクトの設定 → スクリプト プロパティ」に入れてください。'); return; }

  /* 1. 台帳を読む */
  PUB_WIDE_ = true;
  var data = {}, empty = [];
  try {
    PUB_VIEWS.forEach(function (v) {
      var o = v === 'discover' ? discover_() : v === 'guide' ? guide_() : machibito_();
      if (!count_(v, o)) empty.push(v);
      data[v] = o;
    });
  } catch (e) { ui.alert('台帳が読めませんでした。公開していません。\n' + (e.message || e)); return; }
  finally { PUB_WIDE_ = false; }
  if (empty.length) { ui.alert('台帳から1件も読めないページがあります（' + empty.join('・') + '）。\nシートが消えたり壊れたりしていないか確かめてください。公開していません。'); return; }

  /* 2. 画像を写す（まだ Cloudflare にないものだけ） */
  var have = {};
  pub_post_(key, { action: 'list' }).ids.forEach(function (id) { have[id] = true; });
  /* 画像の名前は「ドライブのID-更新日時」。同じファイルを上書きしても、新しい画像として写る */
  var ids = {}, ver = {};
  PUB_VIEWS.forEach(function (v) { pub_walk_(data[v], function (id) { ids[id] = true; }); });
  Object.keys(ids).forEach(function (id) {
    try { var f = DriveApp.getFileById(id); ver[id] = id + '-' + f.getLastUpdated().getTime().toString(36); } catch (e) { ver[id] = id; }
  });
  var todo = Object.keys(ids).filter(function (id) { return !have[ver[id]]; });
  var sent = 0, failed = [], timeUp = false;
  for (var i = 0; i < todo.length; i++) {
    if (Date.now() - t0 > PUB_LIMIT_MS) { timeUp = true; break; }
    try {
      var blob = pub_image_(todo[i]);
      pub_post_(key, { action: 'img', id: ver[todo[i]], type: blob.getContentType(), b64: Utilities.base64Encode(blob.getBytes()) });
      have[ver[todo[i]]] = true; sent++;
    } catch (e) { failed.push(todo[i]); }
  }

  /* 3. 画像のURLを Cloudflare のものに置きかえて、データを出す（まだ写せていない画像はドライブのまま） */
  PUB_VIEWS.forEach(function (v) {
    pub_walk_(data[v], function (id) { return have[ver[id]] ? PUB_SITE + '/img/' + ver[id] : null; });
    data[v].updated = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
    pub_post_(key, { action: 'feed', view: v, data: data[v] });
  });

  var msg = '公開しました。\n画像：新しく ' + sent + ' 枚を写しました。';
  if (timeUp) msg += '\n\n時間切れで、まだ ' + (todo.length - sent - failed.length) + ' 枚残っています。もう一度「公開する」を押すと続きを写します。';
  if (failed.length) msg += '\n\n写せなかった画像が ' + failed.length + ' 枚あります（その画像はドライブから表示します）。';
  ui.alert(msg);
}

function 公開の状態を見る() {
  var out = PUB_VIEWS.map(function (v) {
    try {
      var r = UrlFetchApp.fetch(PUB_SITE + '/api/feed?view=' + v, { muteHttpExceptions: true });
      if (r.getResponseCode() !== 200) return v + '：まだ公開されていません';
      var o = JSON.parse(r.getContentText());
      return v + '：' + (o.updated || '?') + ' に公開（' + count_(v, o) + '件）';
    } catch (e) { return v + '：確認できませんでした'; }
  });
  SpreadsheetApp.getUi().alert(out.join('\n'));
}

/* データの中の Google ドライブ画像を探す。fn が文字列を返したら、その URL に置きかえる */
function pub_walk_(o, fn) {
  if (!o || typeof o !== 'object') return;
  Object.keys(o).forEach(function (k) {
    var v = o[k];
    if (typeof v === 'string') {
      var m = v.match(/^https:\/\/lh3\.googleusercontent\.com\/d\/([\w-]{20,})=w\d+$/);
      if (m) { var r = fn(m[1]); if (typeof r === 'string') o[k] = r; }
    } else pub_walk_(v, fn);
  });
}

/* ドライブの画像を横1200pxに縮めて取り出す。縮められないときは元のまま（10MBまで） */
function pub_image_(id) {
  var r = UrlFetchApp.fetch('https://drive.google.com/thumbnail?id=' + id + '&sz=w1200', {
    headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() }, muteHttpExceptions: true, followRedirects: true
  });
  var ct = String(r.getHeaders()['Content-Type'] || '');
  if (r.getResponseCode() === 200 && /^image\//.test(ct)) return r.getBlob();
  var f = DriveApp.getFileById(id);
  if (f.getSize() > 10 * 1024 * 1024) throw new Error('大きすぎる画像');
  return f.getBlob();
}

function pub_post_(key, body) {
  var r = UrlFetchApp.fetch(PUB_SITE + '/api/publish', {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(body),
    headers: { 'x-publish-key': key }, muteHttpExceptions: true
  });
  var o = {}; try { o = JSON.parse(r.getContentText()); } catch (e) {}
  if (r.getResponseCode() !== 200) throw new Error(o.error || ('Cloudflare への送信に失敗（' + r.getResponseCode() + '）'));
  return o;
}
