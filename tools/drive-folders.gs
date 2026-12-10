/**
 * 大洲カンパニーWEB 掲載台帳 → Googleドライブの画像フォルダ（Code.gs とは別のファイルとして追加）
 *
 * フォルダの形（親フォルダの中）
 *   情報 / 泊まる・歩く・体験する / 季節の見どころ / まちびとファイル
 *     └ タイトル（行ごと）
 *         └ 画像
 *
 * 入れ方（1回だけ）
 *  1. Apps Script の左「ファイル」の＋ → スクリプト → 名前を「drive-folders」にして、このファイルを丸ごと貼る → 保存
 *  2. 上の関数の選択で「はじめに1回だけ実行」を選んで ▶実行（初回は許可を求められる）
 *     - いまサイトで使っている画像をドライブに保存し、画像の列をドライブのリンクに書き換える
 *     - 各シートの右端に「画像フォルダ」の列を作り、その行のフォルダへのリンクを入れる
 *     - 行が追加・編集されたら自動でフォルダを作る仕組み（トリガー）を入れる
 *     - 6分で止まったら、もう一度同じ関数を実行すれば続きから進む
 *
 * 以後：タイトルを書いた行には自動でフォルダができる。画像はそのフォルダに入れ、
 *       画像の共有リンク（リンクを知っている全員・閲覧者）を画像の列に貼る。
 */
var DF_ROOT = '1RvZQIBoUPgAx7cAlBHdMPeU98fHptCNR';
var DF_SHEETS = [
  { sheet: '情報', folder: '情報', title: ['タイトル'], img: '画像（GoogleドライブのURL）' },
  { sheet: '泊まる・歩く・体験する', folder: '泊まる・歩く・体験する', title: ['名前'], img: '画像（GoogleドライブのURL）' },
  { sheet: '季節の見どころ', folder: '季節の見どころ', title: ['見どころの名前'], img: '写真（GoogleドライブのURL）' },
  { sheet: 'まちびと', folder: 'まちびとファイル', title: ['名前', '肩書き・店名'], img: '' } /* 写真は画像フォルダだけ */
];
var DF_COL = '画像フォルダ';

/* 最初に1回だけ実行：画像の移し替え＋フォルダ作成＋トリガー */
function はじめに1回だけ実行() {
  df_installTrigger_();
  df_run_(true);
}

/* トリガーから呼ばれる：フォルダだけ作る（画像は動かさない） */
function df_onChange(e) {
  df_run_(false);
}

function df_installTrigger_() {
  var ss = SpreadsheetApp.getActive();
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'df_onChange'; });
  if (!has) ScriptApp.newTrigger('df_onChange').forSpreadsheet(ss).onChange().create();
}

function df_run_(copyImages) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    var started = Date.now();
    var root = DriveApp.getFolderById(DF_ROOT);
    var ss = SpreadsheetApp.getActive();
    var log = [];
    DF_SHEETS.forEach(function (cfg) {
      var sh = ss.getSheetByName(cfg.sheet);
      if (!sh || sh.getLastRow() < 2) return;
      var head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(function (h) { return String(h).trim(); });
      var cFolder = head.indexOf(DF_COL);
      if (cFolder < 0) {
        cFolder = head.length;
        sh.getRange(1, cFolder + 1).setValue(DF_COL).setFontWeight('bold');
        head.push(DF_COL);
      }
      var cImg = head.indexOf(cfg.img);
      var cTitle = cfg.title.map(function (t) { return head.indexOf(t); });
      var n = sh.getLastRow() - 1;
      var vals = sh.getRange(2, 1, n, head.length).getValues();
      var parent = df_child_(root, cfg.folder);
      for (var i = 0; i < n; i++) {
        if (Date.now() - started > 320000) { log.push('時間切れ：もう一度実行してください'); return; }
        var row = vals[i];
        var title = '';
        cTitle.forEach(function (c) { if (!title && c >= 0) title = String(row[c] || '').trim(); });
        if (!title) continue;
        var name = title.replace(/[\/\\]/g, '・').slice(0, 100);
        var link = String(row[cFolder] || '');
        var fid = (link.match(/folders\/([\w-]{20,})/) || [])[1];
        var folder = null;
        if (fid) { try { folder = DriveApp.getFolderById(fid); if (folder.isTrashed()) folder = null; } catch (err) { folder = null; } }
        if (!folder) {
          folder = df_child_(parent, name);
          sh.getRange(i + 2, cFolder + 1).setValue(folder.getUrl());
        }
        if (!copyImages || cImg < 0) continue;
        var src = String(row[cImg] || '').trim();
        if (!/^https?:\/\//.test(src) || /drive\.google\.com|googleusercontent\.com/.test(src)) continue;
        try {
          var res = UrlFetchApp.fetch(src, { muteHttpExceptions: true, followRedirects: true });
          if (res.getResponseCode() !== 200) { log.push(cfg.sheet + ' ' + title + '：取得できず ' + res.getResponseCode()); continue; }
          var blob = res.getBlob();
          var ext = (src.split('?')[0].match(/\.(jpe?g|png|webp|gif)$/i) || ['', 'jpg'])[1];
          blob.setName(name + '.' + ext.toLowerCase());
          var file = folder.createFile(blob);
          var shared = true;
          try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (err) { shared = false; }
          if (shared) {
            sh.getRange(i + 2, cImg + 1).setValue('https://drive.google.com/file/d/' + file.getId() + '/view');
          } else {
            log.push(cfg.sheet + ' ' + title + '：保存したが共有設定ができないため、元のURLのままにした');
          }
        } catch (err) {
          log.push(cfg.sheet + ' ' + title + '：' + err.message);
        }
      }
    });
    if (log.length) console.log(log.join('\n'));
    else console.log('完了');
  } finally {
    lock.releaseLock();
  }
}

function df_child_(parent, name) {
  var it = parent.getFoldersByName(name);
  return it.hasNext() ? it.next() : parent.createFolder(name);
}
