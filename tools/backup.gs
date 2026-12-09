/**
 * 大洲カンパニーWEB 掲載台帳 の守り（Code.gs などとは別のファイルとして追加）
 *
 *  1. 毎朝、台帳をまるごと複製してバックアップフォルダに残す（30日分。古いものはゴミ箱へ）
 *  2. サイトに出した内容を「最後にうまく読めた内容」としてドライブに保存しておく。
 *     台帳のシートが消された・壊れて1件も読めないときは、Code.gs がこれを代わりに出す
 *
 * 入れ方（1回だけ）
 *  1. Apps Script の左「ファイル」の＋ → スクリプト → 名前を「backup」にして、このファイルを丸ごと貼る → 保存
 *  2. 関数の選択で「守りをはじめる」を選んで ▶実行（初回は許可を求められる）
 *
 * 戻し方
 *  - 少しの書き換え・削除：台帳の「ファイル → 変更履歴 → 変更履歴を表示」から戻す
 *  - シートごと消えた等：バックアップフォルダの複製を開き、シートを右クリック →「コピー先 → 既存のスプレッドシート」で台帳に戻す
 */
var BK_FOLDER_NAME = '大洲カンパニーWEB台帳 バックアップ';
var BK_KEEP_DAYS = 30;

function 守りをはじめる() {
  var has = ScriptApp.getProjectTriggers().some(function (t) { return t.getHandlerFunction() === 'bk_daily'; });
  if (!has) ScriptApp.newTrigger('bk_daily').timeBased().everyDays(1).atHour(5).create();
  bk_daily();
  ['discover', 'guide', 'machibito'].forEach(function (v) {
    try { var o = v === 'discover' ? discover_() : v === 'guide' ? guide_() : machibito_(); if (count_(v, o)) bk_saveSnap_(v, o, true); } catch (e) {}
  });
  console.log('バックアップフォルダ：' + bk_folder_().getUrl());
}

/* 毎朝：台帳をまるごと複製。古いものを片づける */
function bk_daily() {
  var ss = SpreadsheetApp.getActive();
  var folder = bk_folder_();
  var name = ss.getName() + '_' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  DriveApp.getFileById(ss.getId()).makeCopy(name, folder);
  var limit = Date.now() - BK_KEEP_DAYS * 864e5;
  var it = folder.getFilesByType(MimeType.GOOGLE_SHEETS);
  while (it.hasNext()) { var f = it.next(); if (f.getDateCreated().getTime() < limit) f.setTrashed(true); }
}

function bk_folder_() {
  var id = PropertiesService.getScriptProperties().getProperty('BK_FOLDER');
  if (id) { try { var f = DriveApp.getFolderById(id); if (!f.isTrashed()) return f; } catch (e) {} }
  var folder = DriveApp.createFolder(BK_FOLDER_NAME);
  PropertiesService.getScriptProperties().setProperty('BK_FOLDER', folder.getId());
  return folder;
}

/* 最後にうまく読めた内容：30分に1回まで保存 */
function bk_saveSnap_(view, obj, force) {
  var cache = CacheService.getScriptCache(), key = 'snap_saved_' + view;
  if (!force && cache.get(key)) return;
  try {
    var folder = bk_folder_(), name = 'サイト表示_最後の内容_' + view + '.json';
    var text = JSON.stringify(obj), it = folder.getFilesByName(name);
    if (it.hasNext()) it.next().setContent(text); else folder.createFile(name, text, MimeType.PLAIN_TEXT);
    cache.put(key, '1', 1800);
  } catch (e) {}
}
function bk_loadSnap_(view) {
  try {
    var it = bk_folder_().getFilesByName('サイト表示_最後の内容_' + view + '.json');
    return it.hasNext() ? JSON.parse(it.next().getBlob().getDataAsString()) : null;
  } catch (e) { return null; }
}
