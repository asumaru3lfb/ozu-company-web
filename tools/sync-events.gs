/**
 * イベント発信台帳 → WEB掲載台帳「情報」シートへの自動連携（Code.gs・drive-folders とは別のファイルとして追加）
 *
 * 元：大洲城下町 イベント発信台帳「イベント」シート
 *   https://docs.google.com/spreadsheets/d/1c_zFP15gc9YgtE6FV3Sl8B7jscnOtnc8gw6B_6KvVTk/edit
 *
 * 決めごと
 *  - 「裏取り」が OK の行だけを写す。元の「掲載しない」にチェックがある行は写さない
 *  - 写した行は「掲載しない」にチェックを入れておく（勝手にサイトに出ない）。
 *    中身を確かめて、チェックを外したときに初めて掲載される
 *  - 同じイベントは二度写さない（ID 列に元のID「EV-…」を入れて見分ける）
 *  - 一度写した行は、こちらで書き換えても上書きしない（元を直しても反映されない）
 *  - 元の「関わり方ガイドへの掲載」にチェックがある行は、「掲載先（関わり方ガイド）」に丸を付けて、ガイドの列も写す。
 *    ない行は「掲載先（ディスカバー大洲）」に丸。両方に出したいときは、写したあとで丸を足す
 *  - 写したあと、その行の画像フォルダも作る
 *
 * 入れ方（1回だけ）
 *  1. Apps Script の左「ファイル」の＋ → スクリプト → 名前を「sync-events」にして、このファイルを丸ごと貼る → 保存
 *  2. 関数の選択で「連携をはじめる」を選んで ▶実行（初回は許可を求められる）
 *     → いま OK の行を写し、以後10分ごとに自動で確かめる
 */
var SE_SRC_ID = '1c_zFP15gc9YgtE6FV3Sl8B7jscnOtnc8gw6B_6KvVTk';
var SE_SRC_SHEET = 'イベント';
var SE_DST_SHEET = '情報';

function 連携をはじめる() {
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'se_sync'; });
  if (!has) ScriptApp.newTrigger('se_sync').timeBased().everyMinutes(10).create();
  se_sync();
}

function se_sync() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    var src = SpreadsheetApp.openById(SE_SRC_ID).getSheetByName(SE_SRC_SHEET);
    var sv = src.getDataRange().getValues();
    var sh = sv.shift().map(function (h) { return String(h).trim(); });
    var S = function (r, h) { var i = sh.indexOf(h); return i < 0 ? '' : r[i]; };

    var dst = SpreadsheetApp.getActive().getSheetByName(SE_DST_SHEET);
    var dh = dst.getRange(1, 1, 1, dst.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
    var dv = dst.getRange(2, 1, dst.getMaxRows() - 1, dh.length).getValues();
    var cId = dh.indexOf('ID'), cTitle = dh.indexOf('タイトル');
    var done = {};
    dv.forEach(function (r) { var id = txt_(r[cId]); if (id) done[id] = true; });
    /* 空いている行（IDもタイトルも空）を上から使う */
    var free = [];
    dv.forEach(function (r, i) { if (!txt_(r[cId]) && !txt_(r[cTitle])) free.push(i + 2); });

    var added = 0;
    sv.forEach(function (r) {
      var id = txt_(S(r, 'ID'));
      if (!id || done[id]) return;
      if (txt_(S(r, '裏取り')).toUpperCase() !== 'OK') return;
      if (S(r, '掲載しない') === true || txt_(S(r, '掲載しない')).toUpperCase() === 'TRUE') return;
      if (!txt_(S(r, 'イベント名'))) return;
      var row = free.shift();
      if (!row) { row = dst.getMaxRows() + 1; dst.insertRowAfter(dst.getMaxRows()); }

      var st = S(r, '開始日時'), en = S(r, '終了日時');
      var t1 = se_time_(st), t2 = se_time_(en);
      var guide = S(r, '関わり方ガイドへの掲載') === true;
      var link = se_link_(S(r, '元URL'));
      var o = {
        'ID': id,
        '登録日時': Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'),
        '掲載先（ディスカバー大洲）': guide ? '' : '○',
        '掲載先（関わり方ガイド）': guide ? '○' : '',
        'ディスカバーの分類': guide ? '' : 'カレンダー',
        'ガイド：通年・単発': guide ? '単発' : '',
        'タイトル': guide && txt_(S(r, 'ガイド：見出し')) ? txt_(S(r, 'ガイド：見出し')) : txt_(S(r, 'イベント名')),
        '開始日': day_(st),
        '終了日': day_(en) || day_(st),
        '時間': t1 ? t1 + (t2 && t2 !== t1 ? '〜' + t2 : '') : '',
        '場所': txt_(S(r, '場所')),
        '主催・問い合わせ': txt_(S(r, '主催・問い合わせ')),
        '料金': txt_(S(r, '料金')),
        '内容（説明文）': guide && txt_(S(r, 'ガイド：説明文')) ? txt_(S(r, 'ガイド：説明文')) : txt_(S(r, '内容')),
        'いつ（表示用）': guide ? txt_(S(r, 'ガイド：いつ')) : '',
        '申し込み・くわしい案内のURL': guide && url_(S(r, 'ガイド：申し込みURL')) ? url_(S(r, 'ガイド：申し込みURL')) : link,
        'ガイド：受付の状態': guide ? txt_(S(r, 'ガイド：受付の状態')) : '',
        'ガイド：締切': guide ? day_(S(r, 'ガイド：締切日')) : '',
        'タグ（カンマ区切り）': guide ? txt_(S(r, 'ガイド：札')) : '',
        '画像（GoogleドライブのURL）': guide ? txt_(S(r, 'ガイド：写真URL')) : '',
        '情報源': 'イベント発信台帳（' + txt_(S(r, '情報源')) + '）',
        '元URL': txt_(S(r, '元URL')),
        'メモ': txt_(S(r, 'メモ')),
        '掲載しない': true
      };
      var vals = dh.map(function (h) { return h in o ? o[h] : ''; });
      var cFolder = dh.indexOf('画像フォルダ');
      if (cFolder >= 0) vals[cFolder] = dst.getRange(row, cFolder + 1).getValue(); /* 既にあれば残す */
      dst.getRange(row, 1, 1, vals.length).setValues([vals]);
      done[id] = true;
      added++;
    });
    if (added && typeof df_run_ === 'function') { lock.releaseLock(); lock = null; df_run_(false); }
    console.log('連携：' + added + '件');
  } finally {
    if (lock) lock.releaseLock();
  }
}

/* 「2026/12/25 12:00」や日時の値 → 「12:00」（時刻がなければ空） */
function se_time_(v) {
  if (v instanceof Date) { var s = Utilities.formatDate(v, TZ, 'H:mm'); return s === '0:00' ? '' : s; }
  var m = String(v || '').match(/(\d{1,2}):(\d{2})/);
  return m ? Number(m[1]) + ':' + m[2] : '';
}
/* 元URL の中から、ドライブ以外の最初の http(s) のURL */
function se_link_(v) {
  var urls = String(v || '').match(/https?:\/\/[^\s]+/g) || [];
  for (var i = 0; i < urls.length; i++) if (!/drive\.google\.com|docs\.google\.com/.test(urls[i])) return urls[i];
  return '';
}
