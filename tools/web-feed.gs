/**
 * 大洲カンパニーWEB 掲載台帳 → サイトへの自動掲載（この台帳専用の Code.gs）
 *
 * 台帳：大洲カンパニーWEB 掲載台帳（ディスカバー大洲・まちびとファイル・関わり方ガイド）
 *   https://docs.google.com/spreadsheets/d/1tsl4FzFoJAnuFy_xSwCNWjkF2Xlu9voUqZvzsaHLICQ/edit
 *
 * 入れ方（1回だけ）
 *  1. 台帳を開く → 拡張機能 → Apps Script
 *  2. Code.gs の中身をすべて消して、このファイルを丸ごと貼る → 保存
 *  3. デプロイ → 新しいデプロイ → 種類：ウェブアプリ
 *       次のユーザーとして実行：自分／アクセスできるユーザー：全員 → デプロイ（初回は許可を求められる）
 *  4. 表示された「ウェブアプリのURL（…/exec）」を、assets/ozu-company.js の WEB_FEED_URL に入れる
 *  以後、台帳を書き換えるだけでサイトに反映されます（コードを変えたときだけ「デプロイを管理 → 新バージョン」）。
 *
 * URL
 *  …/exec?view=discover   ディスカバー大洲（行事・泊まる歩く体験する・毎月毎週・季節の見どころ）
 *  …/exec?view=guide      関わり方ガイド（いま参加できること・通年・これまで）
 *  …/exec?view=machibito  まちびとファイル
 *
 * 決めごと
 *  - 「掲載しない」にチェックがある行は出さない。読むだけで、台帳には書き込まない
 *  - 必須の項目（台帳で薄い黄色の列）がひとつでも空の行は出さない（REQ_ を参照）
 *  - 画像の列が空なら、その行の「画像フォルダ」に入っている画像（いちばん新しいもの）を使う
 *  - 画像の列に Googleドライブの共有リンクを貼ると、表示用の画像URLに直して出す
 *  - 情報源などの内部の列は外に出さない
 *  - 「情報」の写真も、行ごとの画像フォルダのいちばん新しい画像
 */
var TZ = 'Asia/Tokyo';

function doGet(e) {
  var v = (e && e.parameter && e.parameter.view) || '';
  if (['discover', 'guide', 'machibito'].indexOf(v) < 0) return json_({ error: 'view=discover | guide | machibito' });
  var out = null, err = '';
  try {
    out = v === 'discover' ? discover_() : v === 'guide' ? guide_() : machibito_();
  } catch (x) { err = String(x && x.message || x); }
  /* 台帳が消された・壊れたときは、最後にうまく読めた内容を出す（backup.gs の bk_ 関数） */
  if (!out || count_(v, out) === 0) {
    var last = typeof bk_loadSnap_ === 'function' ? bk_loadSnap_(v) : null;
    if (last) { last.fallback = true; last.reason = err || '台帳から1件も読めなかった'; return json_(last); }
    out = out || { error: err };
  } else if (typeof bk_saveSnap_ === 'function') {
    bk_saveSnap_(v, out);
  }
  out.updated = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
  out.v = 14; /* コードの版。サイト側の確認用 */
  if (IMG_ERR_.length) out.warn = IMG_ERR_;
  return json_(out);
}
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function count_(v, o) {
  if (v === 'discover') return (o.events || []).length + (o.stay || []).length + (o.monthly || []).length + (o.seasons || []).length;
  if (v === 'guide') return (o.items || []).length;
  return (o.people || []).length;
}

/* ---------- 共通 ---------- */
/* 必須の項目。条件つきのものは、その条件の行だけ必須 */
var REQ_ = {
  '情報': function (r) {
    var need = ['タイトル', '内容（説明文）'];
    var d = toD_(r), g = toG_(r), kind = txt_(r['ディスカバーの分類']);
    if (d) need.push('ディスカバーの分類');
    if (d && kind === 'カレンダー') need.push('開始日');
    if ((d && kind === '毎月・毎週') || g) need.push('いつ（表示用）');
    if (g) need.push('ガイド：通年・単発');
    return need;
  },
  '泊まる・歩く・体験する': function () { return ['名前', '説明']; },
  '季節の見どころ': function () { return ['始めの月', '見どころの名前', '説明']; },
  'まちびと': function () { return ['分類', '肩書き・店名', 'くわしい話（段落は空行で区切る）']; }
};
/* 掲載先：「掲載先（ディスカバー大洲）」「掲載先（関わり方ガイド）」の列に丸（○）。両方に丸なら両方に出す */
function maru_(v) { return v === true || /^[○◯〇●ｏoO✓✔]$|^TRUE$/i.test(txt_(v)); }
function toD_(r) { return maru_(r['掲載先（ディスカバー大洲）']) || txt_(r['掲載先']) === 'ディスカバー大洲'; }
function toG_(r) { return maru_(r['掲載先（関わり方ガイド）']) || txt_(r['掲載先']) === '関わり方ガイド'; }
var IMG_ERR_ = [];
var IMG_COLS_ = ['画像（GoogleドライブのURL）', '写真（GoogleドライブのURL）'];

function rows_(name) {
  var sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh) return [];
  var v = sh.getDataRange().getValues();
  var head = v.shift().map(function (h) { return String(h).trim(); });
  return v.map(function (r) {
    var o = {};
    head.forEach(function (h, i) { o[h] = r[i]; });
    return o;
  }).filter(function (o) {
    if (o['掲載しない'] === true) return false;
    if (!head.some(function (h) { return txt_(o[h]); })) return false;
    var need = REQ_[name] ? REQ_[name](o) : [];
    var filled = function (h) { return txt_(o[h]) !== ''; };
    if (!need.filter(function (h) { return IMG_COLS_.indexOf(h) < 0; }).every(filled)) return false;
    /* 画像の列が空なら、画像フォルダの画像で埋める（カレンダーの行事は画像を使わないので見ない） */
    if (txt_(o['ディスカバーの分類']) !== 'カレンダー') {
      IMG_COLS_.forEach(function (c) { if (c in o && !txt_(o[c])) o[c] = folderImg_(o['画像フォルダ']); });
    }
    return need.every(filled);
  });
}
/* 画像フォルダのリンク → 中のいちばん新しい画像の共有リンク（なければ空） */
function folderImg_(link) {
  var m = txt_(link).match(/folders\/([\w-]{20,})/);
  if (!m) return '';
  try {
    var it = DriveApp.getFolderById(m[1]).getFiles(), best = null;
    while (it.hasNext()) {
      var f = it.next();
      if (!/^image\//.test(f.getMimeType()) || f.isTrashed()) continue;
      if (!best || fileTime_(f) > fileTime_(best)) best = f;
    }
    return best ? 'https://drive.google.com/file/d/' + best.getId() + '/view' : '';
  } catch (e) { IMG_ERR_.push(String(e.message || e)); return ''; }
}
/* 入れた日と更新日の新しいほう（古い写真を後から入れても、それを選ぶ） */
function fileTime_(f) { return Math.max(f.getDateCreated().getTime(), f.getLastUpdated().getTime()); }
function txt_(v) { return String(v == null ? '' : v).trim(); }
function day_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  var m = String(v || '').match(/(\d{4})[\/\-.年](\d{1,2})[\/\-.月](\d{1,2})/);
  return m ? m[1] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[3]).slice(-2) : '';
}
function time_(v) {
  if (v instanceof Date) { var s = Utilities.formatDate(v, TZ, 'H:mm'); return s === '0:00' ? '' : s; }
  return txt_(v);
}
/* Googleドライブの共有リンク → 表示できる画像URL。ほかのURLはそのまま */
function img_(v) {
  var s = txt_(v);
  var m = s.match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:export=\w+&)?id=)([\w-]{20,})/) || s.match(/[?&]id=([\w-]{20,})/);
  return m ? 'https://lh3.googleusercontent.com/d/' + m[1] + '=w1200' : s;
}
function url_(v) { var s = txt_(v); return /^https?:\/\//.test(s) ? s : ''; }
function today_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }

/* ---------- ディスカバー大洲 ---------- */
function discover_() {
  var info = rows_('情報').filter(toD_);
  var today = today_();
  var until = Utilities.formatDate(new Date(Date.now() + (typeof PUB_WIDE_ !== 'undefined' && PUB_WIDE_ ? 365 : 60) * 864e5), TZ, 'yyyy-MM-dd'); /* 公開ボタンのときは1年先まで（日付の絞り込みはサイト側） */
  var events = [], monthly = [], stay = [];
  info.forEach(function (r) {
    var kind = txt_(r['ディスカバーの分類']), title = txt_(r['タイトル']);
    if (!title) return;
    var note = txt_(r['内容（説明文）']).replace(/\s+/g, ' ');
    var link = url_(r['申し込み・くわしい案内のURL']);
    if (kind === '毎月・毎週') {
      monthly.push({ title: title, when: txt_(r['いつ（表示用）']), place: txt_(r['場所']), fee: txt_(r['料金']), note: note, url: link, photo: img_(folderImg_(r['画像フォルダ'])) });
    } else if (kind === '泊まる・歩く・体験する') {
      stay.push({ order: 0, title: title, note: note, url: link, label: '公式', photo: img_(folderImg_(r['画像フォルダ'])) });
    } else {
      var start = day_(r['開始日']); if (!start) return;
      var end = day_(r['終了日']) || start; if (end < start) end = start;
      if (end < today || start > until) return;
      if (note.length > 90) note = note.slice(0, 88) + '…';
      events.push({ id: txt_(r['ID']), title: title, start: start, end: end, time: time_(r['時間']), place: txt_(r['場所']), by: txt_(r['主催・問い合わせ']), note: note, src: link });
    }
  });
  events.sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });
  rows_('泊まる・歩く・体験する').forEach(function (r) {
    if (!txt_(r['名前'])) return;
    stay.push({ order: Number(r['並び順']) || 99, title: txt_(r['名前']), note: txt_(r['説明']), url: url_(r['リンクURL']), label: txt_(r['リンクの文字']) || '公式', photo: img_(folderImg_(r['画像フォルダ'])) /* 写真は画像フォルダのいちばん新しい画像だけ */ });
  });
  stay.sort(function (a, b) { return a.order - b.order; });
  var months = {};
  rows_('季節の見どころ').forEach(function (r) {
    var m = Number(r['始めの月']); if (!(m >= 1 && m <= 12) || !txt_(r['見どころの名前'])) return;
    var mo = months[m] = months[m] || { m: m, head: '', photo: '', cap: '', items: [] };
    if (!mo.head && txt_(r['月の見出し'])) mo.head = txt_(r['月の見出し']);
    var ph = img_(folderImg_(r['画像フォルダ'])); /* 写真は画像フォルダの中のいちばん新しい画像 */
    if (!mo.photo && ph) mo.photo = ph;
    var em = Number(r['終わりの月']);
    mo.items.push({ when: '', name: txt_(r['見どころの名前']), chip: '', note: txt_(r['説明']), url: '', label: '', photo: ph, cap: '', end: (em >= 1 && em <= 12 && em !== m) ? em : 0 });
  });
  var seasons = Object.keys(months).map(function (k) { return months[k]; }).sort(function (a, b) { return a.m - b.m; });
  return { events: events, stay: stay, monthly: monthly, seasons: seasons };
}

/* ---------- 関わり方ガイド ---------- */
function guide_() {
  var today = today_();
  var items = [];
  rows_('情報').forEach(function (r) {
    if (!toG_(r) || !txt_(r['タイトル'])) return;
    var yearRound = txt_(r['ガイド：通年・単発']) === '通年';
    var end = day_(r['終了日']);
    var status = txt_(r['ガイド：受付の状態']) || '受付中';
    var place;
    if (yearRound) place = '通年';
    else if (status === '募集は終了' || (end && end < today)) { place = 'これまで'; status = '募集は終了'; }
    else place = 'いま';
    items.push({
      id: txt_(r['ID']), place: place, status: status, title: txt_(r['タイトル']),
      desc: txt_(r['内容（説明文）']), when: txt_(r['いつ（表示用）']), where: txt_(r['場所']),
      fee: txt_(r['料金']), by: txt_(r['主催・問い合わせ']), url: url_(r['申し込み・くわしい案内のURL']),
      tags: txt_(r['タグ（カンマ区切り）']).split(/[,、]/).map(function (s) { return s.trim(); }).filter(String),
      photo: img_(folderImg_(r['画像フォルダ'])), start: day_(r['開始日']), deadline: '', until: yearRound ? '' : end
    });
  });
  items.sort(function (a, b) { return (b.start || '') < (a.start || '') ? -1 : 1; });
  return { items: items };
}

/* ---------- まちびとファイル ---------- */
function machibito_() {
  var people = rows_('まちびと').map(function (r) {
    return {
      id: txt_(r['ID']), section: txt_(r['分類']), name: txt_(r['名前']), role: txt_(r['肩書き・店名']),
      quote: txt_(r['ひとこと']),
      long: txt_(r['くわしい話（段落は空行で区切る）']), place: txt_(r['会える場所']),
      links: [1, 2, 3].map(function (i) { /* 関連リンクは3つまで。URLがあるものだけ出す */
        return { url: url_(r['関連リンク' + i + '（URL）']), text: txt_(r['関連リンク' + i + '（表示する文字）']) };
      }).filter(function (l) { return l.url; }),
      photo: img_(folderImg_(r['画像フォルダ'])) /* 写真は画像フォルダのいちばん新しい画像だけ */,
      order: Number(r['並び順']) || 999
    };
  });
  people.sort(function (a, b) { return a.order - b.order; });
  /* ID は必須ではない。空の行は自動で番号をつける（話のシートを開くのに使う） */
  people.forEach(function (p, i) { if (!p.id) p.id = 'mb' + (i + 1); });
  return { people: people };
}
