/**
 * 大洲カンパニー お問い合わせフォーム（2026.12.03 MTG の決定にもとづく）
 *
 * 使い方
 *  1. キタMのGoogleアカウントで https://script.google.com/ を開き「新しいプロジェクト」
 *  2. このファイルの中身を全部貼り付けて保存
 *  3. NOTIFY_TO にメーリングリストのアドレスを入れる（決まるまでは自分のアドレスでOK）
 *  4. 関数「setup」を選んで実行 → 権限を許可
 *     → フォームができ、回答が「OZU 555 PROJECT（おおず2030ビジョン）」の
 *       「お問い合わせ」タブに1行ずつ入り、通知メールが届くようになります
 *  5. 実行ログに出る「回答用URL」をサイトのお問い合わせボタンに設定します（三好）
 *
 *  ※ setup は1回だけ実行してください（2回目以降は新しいフォームがもう1つできます）
 */

const SHEET_ID  = '1zZsfx-AWhpS7xy8rRahLFacU4IMneAV2HE68_3KVDmA';
const SHEET_TAB = 'お問い合わせ';
const NOTIFY_TO = 'kita-management@kita-m.com'; // ← メーリングリストができたら差し替え

// 「お問い合わせ」タブの列（右側3列は対応管理用。人が書き込みます）
const HEADERS = [
  '受付日時', 'お問い合わせの種類', '個人／法人', 'お名前', 'ふりがな', 'メールアドレス', '電話番号',
  '会社・団体名', '部署・役職', 'お住まい', '関わりたいこと・できること', '関心のあるテーマ',
  '空き家：ご用件', 'ご相談内容', '大洲カンパニーを知ったきっかけ',
  '担当', '対応状況', '対応メモ'
];

const TYPES = {
  general: 'イベントや参加方法について聞きたい',
  person:  '個人として関わりたい（仕事・スキル・活動で協力したい）',
  company: '企業・団体として関わりたい',
  house:   '空き家・物件について',
  event:   '大洲でイベントや企画をやりたい',
  other:   'その他'
};

function setup() {
  const form = FormApp.create('大洲カンパニー お問い合わせ');
  form.setDescription(
    '大洲カンパニー事務局（一般社団法人キタ・マネジメント）へのお問い合わせフォームです。\n' +
    '大洲に住んでいる方も、遠くにいる方も、気軽にご連絡ください。内容を確認し、担当者からご連絡します。');
  form.setCollectEmail(false);
  form.setConfirmationMessage('お問い合わせありがとうございました。内容を確認のうえ、担当者からご連絡します。');

  // 1. あなたについて
  form.addSectionHeaderItem().setTitle('あなたについて');
  form.addTextItem().setTitle('お名前').setRequired(true);
  form.addTextItem().setTitle('ふりがな');
  form.addTextItem().setTitle('メールアドレス').setRequired(true)
    .setValidation(FormApp.createTextValidation().requireTextIsEmail().build());
  form.addTextItem().setTitle('電話番号');
  form.addMultipleChoiceItem().setTitle('個人／法人').setRequired(true)
    .setChoiceValues(['個人として', '企業・団体として']);
  form.addMultipleChoiceItem().setTitle('お住まい').setRequired(true)
    .setChoiceValues(['大洲市内', '愛媛県内（大洲市外）', '愛媛県外']);

  // 2. お問い合わせの種類（ここで分かれる）
  const typeItem = form.addMultipleChoiceItem().setTitle('お問い合わせの種類').setRequired(true);

  const pPerson = form.addPageBreakItem().setTitle('個人として関わりたい方へ');
  form.addCheckboxItem().setTitle('関わりたいこと・できること')
    .setChoiceValues(['イベントの手伝い・ボランティア', 'デザイン・写真・映像', 'IT・AI・Web', '企画・イベント運営',
                      '発信（SNS・記事）', '仕事として大洲で働きたい'])
    .showOtherOption(true);

  const pCompany = form.addPageBreakItem().setTitle('企業・団体として関わりたい方へ');
  form.addTextItem().setTitle('会社・団体名').setRequired(true);
  form.addTextItem().setTitle('部署・役職');
  form.addCheckboxItem().setTitle('関心のあるテーマ')
    .setChoiceValues(['観光', 'ものづくり', '教育・研修', '健康・ウェルネス', 'AI・デジタル', '協賛・出資'])
    .showOtherOption(true);

  const pHouse = form.addPageBreakItem().setTitle('空き家・物件について');
  form.addMultipleChoiceItem().setTitle('空き家：ご用件')
    .setChoiceValues(['住む家を探している', 'お店・事務所の物件を探している', '空き家を貸したい・売りたい'])
    .showOtherOption(true);

  const pCommon = form.addPageBreakItem().setTitle('ご相談内容');
  form.addParagraphTextItem().setTitle('ご相談内容').setRequired(true)
    .setHelpText('聞きたいこと、やってみたいこと、時期などを自由にお書きください。');
  form.addMultipleChoiceItem().setTitle('大洲カンパニーを知ったきっかけ')
    .setChoiceValues(['LINE', 'Instagram', 'note', 'チラシ・名刺', '知人の紹介', 'イベント・記者発表会'])
    .showOtherOption(true);

  // 分岐：種類ごとのページ → 最後は全員「ご相談内容」へ
  typeItem.setChoices([
    typeItem.createChoice(TYPES.general, pCommon),
    typeItem.createChoice(TYPES.person,  pPerson),
    typeItem.createChoice(TYPES.company, pCompany),
    typeItem.createChoice(TYPES.house,   pHouse),
    typeItem.createChoice(TYPES.event,   pCommon),
    typeItem.createChoice(TYPES.other,   pCommon)
  ]);
  pPerson.setGoToPage(pCommon);
  pCompany.setGoToPage(pCommon);
  pHouse.setGoToPage(pCommon);

  // 回答時に「お問い合わせ」タブへ書き込む
  ScriptApp.newTrigger('onContactSubmit').forForm(form).onFormSubmit().create();
  PropertiesService.getScriptProperties().setProperty('FORM_ID', form.getId());

  prepareSheet_();
  Logger.log('回答用URL：' + form.getPublishedUrl());
  Logger.log('短縮URL  ：' + form.shortenFormUrl(form.getPublishedUrl()));
  Logger.log('編集用URL：' + form.getEditUrl());
}

function prepareSheet_() {
  const sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_TAB);
  sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
    .setFontWeight('bold').setBackground('#004896').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  const col = HEADERS.indexOf('対応状況') + 1;
  sh.getRange(2, col, 999, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(['未対応', '対応中', '完了', '対応不要']).build());
}

function onContactSubmit(e) {
  const v = {};
  e.response.getItemResponses().forEach(r => {
    const a = r.getResponse();
    v[r.getItem().getTitle()] = Array.isArray(a) ? a.join('、') : a;
  });
  // 2026.12.15 の項目変更：「企業・団体名」は「会社・団体名」の列へ、「部署」「役職」は「部署・役職」の列へ
  if (v['企業・団体名']) v['会社・団体名'] = v['企業・団体名'];
  if (v['部署'] || v['役職']) v['部署・役職'] = [v['部署'], v['役職']].filter(Boolean).join('／');
  v['受付日時'] = e.response.getTimestamp();
  v['対応状況'] = '未対応';

  const sh = SpreadsheetApp.openById(SHEET_ID).getSheetByName(SHEET_TAB);
  sh.appendRow(HEADERS.map(h => v[h] || ''));

  const url = 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/edit#gid=' + sh.getSheetId();
  const body = [
    '大洲カンパニーのフォームにお問い合わせがありました。',
    '',
    '種類：' + (v['お問い合わせの種類'] || ''),
    '個人／法人：' + (v['個人／法人'] || '') + (v['会社・団体名'] ? '（' + v['会社・団体名'] + '）' : ''),
    'お名前：' + (v['お名前'] || ''),
    '',
    (v['ご相談内容'] || ''),
    '',
    '対応する人は、シートの「担当」に名前を入れてください：',
    url
  ].join('\n');
  MailApp.sendEmail(NOTIFY_TO, '【大洲カンパニー】お問い合わせ：' + (v['お問い合わせの種類'] || ''), body);
}


/**
 * 2026.12.15 の修正（すでにあるフォームを直す）
 *  ・見出し「あなたについて」を消す
 *  ・「個人／法人」で「企業・団体として」を選んだ人だけ、次のページで
 *    「企業・団体名」「部署」「役職」を聞く（「個人として」を選んだ人には出ない）
 *  ・そのあとは全員「お住まい」「お問い合わせの種類」へ進み、これまでどおり種類ごとに分かれる
 *  ・最後に「個人情報の取り扱い」への同意（必須）を足す
 *  ・「企業・団体として関わりたい方へ」のページには「関心のあるテーマ」だけが残る
 * 会員ID（LINEから自動で入る欄）や、ほかの項目はそのまま。回答の行き先・通知メールも変わりません。
 * 途中まで直したフォームに実行しても、足りないところだけ直します。
 */
function updateForm20261215() {
  const id = PropertiesService.getScriptProperties().getProperty('FORM_ID');
  if (!id) throw new Error('FORM_ID がありません。フォームを作ったプロジェクトで実行してください');
  const form = FormApp.openById(id);
  const find = t => form.getItems().filter(i => i.getTitle() === t)[0];
  if (find('企業・団体について')) throw new Error('すでに修正済みです（2回目は実行しないでください）');

  // 見出し「あなたについて」を消す
  const head = form.getItems(FormApp.ItemType.SECTION_HEADER).filter(i => i.getTitle() === 'あなたについて')[0];
  if (head) form.deleteItem(head);

  const kind = find('個人／法人');
  const company = find('会社・団体名') || find('企業・団体名');
  const live = find('お住まい');
  if (!kind || !company || !live) throw new Error('「個人／法人」「会社・団体名」「お住まい」のどれかが見つかりません');

  // 企業・団体名／部署／役職（企業・団体の方だけのページ）
  company.asTextItem().setTitle('企業・団体名').setRequired(true).setHelpText('');
  const dept = find('部署・役職') || find('部署');
  if (dept) dept.asTextItem().setTitle('部署').setRequired(false);
  const role = find('役職') || form.addTextItem().setTitle('役職');

  // 並び：個人／法人 → [企業・団体について] 企業・団体名・部署・役職 → [お問い合わせについて] お住まい・種類 …
  const pOrg = form.addPageBreakItem().setTitle('企業・団体について');
  const pMain = form.addPageBreakItem().setTitle('お問い合わせについて');
  let at = kind.getIndex() + 1;
  [pOrg, company, dept, role, pMain].filter(Boolean).forEach(it => form.moveItem(it.getIndex(), at++));
  // 「お住まい」「お問い合わせの種類」は「お問い合わせについて」のページへ
  const type = find('お問い合わせの種類');
  form.moveItem(live.getIndex(), at++);
  if (type) form.moveItem(type.getIndex(), at++);

  // 分岐：個人として → お問い合わせについて ／ 企業・団体として → 企業・団体について
  const k = kind.asMultipleChoiceItem();
  k.setChoices(k.getChoices().map(c =>
    k.createChoice(c.getValue(), c.getValue().indexOf('企業') >= 0 ? pOrg : pMain)));

  // 個人情報の取り扱い（最後・必須）
  if (!find('個人情報の取り扱い')) {
    form.addCheckboxItem().setTitle('個人情報の取り扱い').setRequired(true)
      .setHelpText(
        'ご記入いただいた個人情報は、お問い合わせへの回答と、大洲カンパニーからのご連絡のためだけに使います。' +
        '法令にもとづく場合を除き、ご本人の同意なく第三者に提供することはありません。')
      .setChoiceValues(['上記の個人情報の取り扱いに同意する']);
  }

  form.getItems().forEach((it, i) => Logger.log(i + '. ' + it.getType() + '　' + it.getTitle()));
  Logger.log('修正しました：' + form.getEditUrl());
}
