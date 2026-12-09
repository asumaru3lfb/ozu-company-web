/* 大洲カンパニー 6ページの共通の動き（矢印スライド・カレンダーのポップアップ・ホバー・文言） */
(function(){
function ready(f){document.readyState!=='loading'?f():document.addEventListener('DOMContentLoaded',f)}
/* 台帳から自動で載せる。台帳の Code.gs（ウェブアプリ）のURL（…/exec）を FEED_URL に入れる。
   空のあいだは何もしない（HTMLに書いてある今の内容が出る）。
   ?view=guide     … 関わり方ガイド（tools/guide-feed.gs）
   ?view=machibito … まちびとファイル（tools/machibito-feed.gs） */
var FEED_URL='';
function feedUrl(view){return FEED_URL+(FEED_URL.indexOf('?')<0?'?':'&')+'view='+view}
var GUIDE_FEED_URL=FEED_URL?feedUrl('guide'):'';
function guideFeed(){
  if(!GUIDE_FEED_URL||!/\/guide\//.test(location.pathname))return;
  var esc=function(t){var d=document.createElement('div');d.textContent=t==null?'':String(t);return d.innerHTML};
  var today=new Date();today.setHours(0,0,0,0);
  var chipCls={'受付中':'go','日程待ち':'ol','募集は終了':'done'};
  fetch(GUIDE_FEED_URL,{cache:'no-store'}).then(function(r){return r.json()}).then(function(data){
    (data.items||[]).forEach(function(it){
      var closed=it.until&&new Date(it.until+'T23:59:59')<today;
      var place=it.place;if(place==='いま参加できること'&&closed)place='これまでにあった手伝い';
      var chips='<span class="chip '+(chipCls[closed?'募集は終了':it.status]||'ol')+'">'+esc(closed?'募集は終了':it.status)+'</span>'+(it.tags||[]).map(function(t){return '<span class="chip ol">'+esc(t)+'</span>'}).join('');
      if(place==='いま参加できること'){
        var meta=[['いつ',it.when],['どこで',it.where],['費用',it.fee],['募集元',it.by]].filter(function(m){return m[1]}).map(function(m){return '<li><b>'+m[0]+'</b><span>'+esc(m[1])+'</span></li>'}).join('');
        var art=document.createElement('article');art.className='op oc-fed';art.dataset.id=it.id||'';
        art.innerHTML='<div>'+chips+'</div><h4>'+esc(it.title)+'</h4>'+(it.desc?'<p>'+esc(it.desc)+'</p>':'')+(meta?'<ul class="meta">'+meta+'</ul>':'')+(it.url?'<a class="apply" href="'+esc(it.url)+'" target="_blank" rel="noopener"><span>申し込む</span></a>':'');
        var sh=document.getElementById('now');if(!sh)return;
        var last=sh,n=sh.nextElementSibling;while(n&&n.matches('article.op,p.note')){last=n;n=n.nextElementSibling}
        last.after(art);
      }else{
        var id=place==='毎年この時期にあること'?'season':'past';
        var sh2=document.getElementById(id);if(!sh2)return;
        var rail=sh2.parentElement.querySelector('#'+id+' ~ .oc-car .rail, #'+id+' ~ .rail');if(!rail)return;
        var a=document.createElement(it.url?'a':'div');a.className='rc'+(it.photo?'':' np')+' oc-fed';
        if(it.url){a.href=it.url;a.target='_blank';a.rel='noopener'}
        a.innerHTML=(it.photo?'<div class="ph"><img src="'+esc(it.photo)+'" alt="'+esc(it.title)+'" loading="lazy"></div>':'')+(it.when?'<p class="when">'+esc(it.when)+'</p>':'')+'<h4>'+esc(it.title)+'</h4>'+(it.desc?'<p>'+esc(it.desc)+'</p>':'')+(it.where||it.fee?'<p>'+esc([it.where,it.fee].filter(Boolean).join('・'))+'</p>':'')+'<div>'+chips+'</div>'+(it.url?'<span class="go">くわしい案内</span>':'');
        if(id==='past')rail.insertBefore(a,rail.firstChild);else rail.appendChild(a);
      }
    });
  }).catch(function(){});
}
/* まちびとファイル：②まちびと名鑑で「載せてよい」に○がある人を、5つのセクション＋地域の絞り込みで出す */
var MB_SEC={
  '店や宿を営む人':{id:'g-shop',sub:'町家の店・宿・カフェ',lead:'町家を直して開いた店と宿。多くは、この10年で城下町に入ってきた人たちです。',idx:'店や宿'},
  'ものをつくる人':{id:'g-maker',sub:'菓子・酒・ビール・木工・農業・養蚕',lead:'大洲の素材で、ものをつくっている人たち。',idx:'つくる'},
  '行事・文化を受け継ぐ人':{id:'g-culture',sub:'鵜飼・鉄砲隊・神楽・まち歩きの案内',lead:'鵜飼、鉄砲隊、神楽。季節の行事を受け継いでいる人たち。',idx:'行事'},
  'まちを動かす人':{id:'g-maker2',sub:'空き家の再生・地域の会・行政・発信',lead:'空き家を直し、地域の会をつくり、まちの外へ伝えている人たち。',idx:'まち'},
  '大洲で新しく始めた人':{id:'g-new',sub:'移住・Uターン・協力隊・起業',lead:'大洲に来て、または戻ってきて、何かを始めた人たち。大洲で何か始めたい人が、いちばん話を聞きたい相手です。',idx:'始めた'}
};
var MB_AREAS=['城下町（肱南）','大洲地区（城下町の外）','長浜（海）','肱川・河辺（山）','そのほかの市内'];
var PIN='<svg class="pin" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5a4.6 4.6 0 0 0-4.6 4.6c0 3.4 4.6 8.4 4.6 8.4s4.6-5 4.6-8.4A4.6 4.6 0 0 0 8 1.5zm0 6.3a1.7 1.7 0 1 1 0-3.4 1.7 1.7 0 0 1 0 3.4z"/></svg>';
/* ディスカバー大洲の行事：台帳「イベント」シートから（tools/events-feed.gs）。
   FEED_URL が空のあいだ、または読めなかったときは、ページに埋め込んだ行事（kyouData）のまま */
function eventsFeed(){
  if(!/\/discover\//.test(location.pathname)||typeof window.ozRenderEvents!=='function')return;
  var url=(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&new URLSearchParams(location.search).get('evtest'))||(FEED_URL?feedUrl('events'):'');
  if(!url)return;
  fetch(url,{cache:'no-store'}).then(function(r){return r.json()}).then(function(d){
    if(d&&Array.isArray(d.events))window.ozRenderEvents(d);
  }).catch(function(){});
}
function machibitoFeed(){
  var url=(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&new URLSearchParams(location.search).get('feedtest'))||(FEED_URL?feedUrl('machibito'):'people.json');/* FEED_URL が空のあいだは、台帳から書き出した machibito/people.json を読む *//* feedtest はローカル確認用 */
  if(!url||!/\/machibito\//.test(location.pathname))return;
  fetch(url,{cache:'no-store'}).then(function(r){return r.json()}).then(function(data){
    var ps=(data&&data.people)||[];if(!ps.length)return;
    renderMachibito(ps);
  }).catch(function(){});
}
function renderMachibito(ps){
  ps=ps.filter(function(p){return !/OZU STORIES/.test(p.role+p.name)});/* OZU STORIES の案内は出さない */
  var esc=function(t){var d=document.createElement('div');d.textContent=t==null?'':String(t);return d.innerHTML};
  var img=function(u){var m=String(u||'').match(/^https:\/\/ozu555-linesite\.[^/]+\/_s\/[^/]+\/(pages\/.+)$/);return m?'../'+m[1]:u};
  var who=function(p){return p.name?p.name+'さん':p.role};
  var meet=document.getElementById('meet');if(!meet)return;
  var meetBand=meet.closest('.oc-band')||meet;
  var parent=meetBand.parentNode;
  /* 今の人の節（1〜5）を外す */
  [].slice.call(document.querySelectorAll('.rowh[id^="g-"]')).forEach(function(h){
    var band=h.closest('.oc-band');
    if(band&&band!==meetBand){band.remove();return}
    var n=h.nextElementSibling;while(n&&!n.matches('.rowh,.sec,#todayw')){var x=n.nextElementSibling;n.remove();n=x}h.remove();
  });
  /* 地域の絞り込み */
  var areas=MB_AREAS.filter(function(a){return ps.some(function(p){return p.area===a})});
  var bar=document.createElement('div');bar.className='mb-area';bar.setAttribute('role','group');bar.setAttribute('aria-label','地域で絞り込む');
  bar.innerHTML='<span class="mb-area-h" id="g-area">地域で絞り込む</span>'+['すべて'].concat(areas).map(function(a,i){return '<button type="button" aria-pressed="'+(i?'false':'true')+'" data-area="'+(i?esc(a):'')+'">'+esc(a)+'</button>'}).join('');
  /* セクションごとに */
  var bands=[],k=0;
  Object.keys(MB_SEC).forEach(function(sec){
    var list=ps.filter(function(p){return p.section===sec});if(!list.length)return;
    var m=MB_SEC[sec];k++;
    var band=document.createElement('section');band.className='oc-band mb-sec'+((k%2)?' alt':'');band.dataset.sec=sec;
    var cards=list.map(function(p){
      var ph=img(p.photo);
      return '<button class="mc" type="button" data-id="'+esc(p.id)+'" data-area="'+esc(p.area)+'"><div class="ph">'+(ph?'<img src="'+esc(ph)+'" alt="" loading="lazy">'+(p.photoIsShop?'<span class="pl">お店</span>':''):'<span class="nb">'+esc(p.name||p.role)+'</span>')+'</div>'+
        (p.tag?'<span class="tag u">'+esc(p.tag)+'</span>':'')+
        (p.name?'<p class="n">'+esc(p.name)+'<small>さん</small></p><p class="r">'+esc(p.role)+'</p>':'<p class="n">'+esc(p.role)+'</p>')+
        '<p class="mb-ar">'+esc(p.area)+'</p>'+(p.line?'<p class="ln">'+esc(p.line)+'</p>':'')+'<p class="o">'+(p.long?'話を読む':'')+'</p></button>';
    }).join('');
    band.innerHTML='<div class="rowh" id="'+m.id+'"><h3><span class="no">'+k+'</span>'+esc(sec)+'</h3><span class="mb-n">'+list.length+'組</span></div><p class="rowl">'+esc(m.lead)+'</p><div class="car">'+cards+'</div>';
    bands.push(band);
  });
  var first=bands[0];
  bands.forEach(function(b){parent.insertBefore(b,meetBand)});
  if(first)first.insertBefore(bar,first.firstChild);
  /* 上のメニューと「このページの中」 */
  var jump=document.getElementById('jump');
  if(jump)jump.innerHTML=Object.keys(MB_SEC).filter(function(s){return ps.some(function(p){return p.section===s})}).map(function(s){
    var p=ps.filter(function(q){return q.section===s&&q.photo})[0];
    return '<li><a href="#'+MB_SEC[s].id+'">'+(p?'<img src="'+esc(img(p.photo))+'" alt="">':'')+'<span><b>'+esc(s)+'</b><small>'+esc(MB_SEC[s].sub)+'</small></span><i>↓</i></a></li>'}).join('');
  var pidx=document.getElementById('pidx');
  if(pidx){var nn=0;pidx.innerHTML=bands.map(function(b){var m=MB_SEC[b.dataset.sec];return '<a href="#'+m.id+'"><i>'+(++nn)+'</i>'+esc(m.idx)+'</a>'}).join('')+'<a href="#meet">会う</a>'}
  /* 話のシート（openP で開く。他のページからの #p1 などもそのまま使える） */
  ps.forEach(function(p){
    var old=document.getElementById(p.id);if(old&&old.classList.contains('sheet'))old.remove();
    var s=document.createElement('div');s.className='sheet';s.id=p.id;s.setAttribute('role','dialog');s.setAttribute('aria-modal','true');s.setAttribute('aria-label',who(p));
    var body=(p.long||p.intro||'').split(/\n\s*\n/).filter(String).map(function(t){return '<p class="s">'+esc(t)+'</p>'}).join('');
    s.innerHTML='<div class="bar"><span>まちびとファイル'+(p.photoIsShop?'　写真はお店':'')+'</span><button class="x" type="button" onclick="closeP()">閉じる ×</button></div>'+
      (p.photo?'<img src="'+esc(img(p.photo))+'" alt="'+esc(who(p))+'">':'')+'<div class="in">'+(p.name?'<p class="r">'+esc(p.role)+'</p><h2>'+esc(who(p))+'</h2>':'<h2>'+esc(p.role)+'</h2>')+
      (p.quote?'<p class="c">「'+esc(p.quote)+'」</p>':'')+body+
      (p.place?'<p class="w">'+PIN+'会える場所：'+esc(p.place)+'</p>':'')+
      (p.hours?'<p class="hrs"><b>営業日・営業時間</b>'+esc(p.hours).replace(/\n/g,'<br>')+'</p>':'')+
      (p.url?'<p class="from"><a href="'+esc(p.url)+'" target="_blank" rel="noopener">紹介記事を読む</a></p>':'')+
      (p.credit?'<p class="from">写真：'+esc(p.credit)+'</p>':'')+
      '<button class="back" type="button" onclick="closeP()">一覧に戻る</button></div>';
    document.body.appendChild(s);
  });
  document.addEventListener('click',function(e){var c=e.target.closest('.mb-sec .mc,#today .mc[data-id]');if(c&&window.openP)openP(c.dataset.id)});
  /* きょう開いている店：営業時間か定休日がある人から作る */
  var tb=document.getElementById('today'),tw=document.getElementById('todayw');
  if(tb&&tw){
    var t=new Date(),W='日月火水木金土'[t.getDay()];
    var open=ps.filter(function(p){return (p.hours||p.closed.length)&&p.closed.indexOf(W)<0});
    tb.innerHTML=open.map(function(p){var ph=img(p.photo);return '<button class="mc" type="button" data-id="'+esc(p.id)+'"><div class="ph">'+(ph?'<img src="'+esc(ph)+'" alt="" loading="lazy">':'')+'</div><p class="n">'+esc(p.name?p.role:p.role)+'</p><p class="r">'+esc(p.place)+'</p><p class="o">'+(p.hours?'きょう '+esc(p.hours.split('\n')[0]):'')+'</p></button>'}).join('');
    var tn=document.getElementById('todayn');if(tn)tn.textContent=open.length+'軒';
    tw.style.display=open.length?'':'none';
  }
  /* 絞り込みの動き */
  bar.addEventListener('click',function(e){
    var b=e.target.closest('button');if(!b)return;var a=b.dataset.area;
    bar.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
    bands.forEach(function(band){var n=0;band.querySelectorAll('.mc').forEach(function(c){var on=!a||c.dataset.area===a;c.style.display=on?'':'none';if(on)n++});
      band.querySelector('.mb-n').textContent=n+'組';band.classList.toggle('mb-empty',!n)});
    document.querySelectorAll('.car').forEach(function(r){r.scrollLeft=0;r.dispatchEvent(new Event('scroll'))});
  });
  bands.forEach(function(b){b.querySelectorAll('.car').forEach(ocCar)});
  if(tb&&!tb.closest('.oc-car'))ocCar(tb);
  /* 他のページから #g-shop や #p1 で来たとき */
  var id=location.hash.slice(1),el=id&&document.getElementById(id);
  if(el){if(el.classList.contains('sheet')&&window.openP)openP(id);else el.scrollIntoView({block:'start'})}
}
/* 横に動くカードに左右の矢印（PCだけ表示） */
function ocCar(r){
  if(r.closest('.oc-car'))return;
  var box=document.createElement('div');box.className='oc-car';r.parentNode.insertBefore(box,r);box.appendChild(r);
  function mk(c,t,l){var b=document.createElement('button');b.type='button';b.className='oc-arw '+c;b.textContent=t;b.setAttribute('aria-label',l);box.appendChild(b);return b}
  var p=mk('prev','＜','前のカードへ'),x=mk('next','＞','次のカードへ');
  function step(){return Math.max(240,r.clientWidth*0.8)}
  p.onclick=function(){r.scrollBy({left:-step(),behavior:'smooth'})};
  x.onclick=function(){r.scrollBy({left:step(),behavior:'smooth'})};
  function upd(){p.disabled=r.scrollLeft<8;x.disabled=r.scrollLeft+r.clientWidth>=r.scrollWidth-8}
  r.addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);setTimeout(upd,400);upd();
}
ready(function(){
  guideFeed();
  eventsFeed();
  if(!document.querySelector('link[href*="family=Barlow"]')){var lf=document.createElement('link');lf.rel='stylesheet';lf.href='https://fonts.googleapis.com/css2?family=Barlow:wght@700;800&display=swap';document.head.appendChild(lf)}
  /* 大見出しごとに、その下の中身をひとつのセクションにまとめる（背景を交互に変えて区切りを見せる） */
  var PARENT='.sec:not(:has(h2 i)):not(:has(h2 .no)):not(:has(+ .tl)):not(:has(.es)),.rowh:not(:has(.no)),.ghead,.chh,#todayw';
  document.querySelectorAll('.wrap').forEach(function(wrap){
    var kids=[].slice.call(wrap.children),cur=null,n=0,sel=PARENT;
    if(!kids.some(function(el){try{return el.matches(PARENT)}catch(e){return false}}))sel='.sec:has(h2 i),.sec:has(h2 .no),.sh,.rowh';
    kids.forEach(function(el){
      var isP=false;try{isP=el.matches(sel)}catch(e){}
      if(isP){cur=document.createElement('section');cur.className='oc-band'+((n++%2)?' alt':'');wrap.insertBefore(cur,el)}
      if(cur)cur.appendChild(el);
    });
  });
  /* 「まで」の字はなし */
  function nomade(root){(root.querySelectorAll?root:document).querySelectorAll('.db span').forEach(function(s){if(s.textContent.trim()==='まで')s.style.display='none'})}
  nomade(document);
  /* ヘッダーの「OZU 555 PROJECT」は、TOPのOZU 555のブロックへ */
  document.querySelectorAll('.oc-hd a[href*="ozu555.html"]').forEach(function(a){a.setAttribute('href',a.getAttribute('href').replace('ozu555.html','#p555'))});
  /* ヘッダーをTOPと同じ形に：英字ロゴ、イラスト付きの3メニュー、右端に黄色のLINE登録と小さな「お問い合わせ」 */
  var brand=document.querySelector('.oc-brand'),nav=document.querySelector('.oc-nav'),ocr=document.querySelector('.oc-r');
  var TOPURL=brand?brand.getAttribute('href'):'../';
  if(brand){brand.lastChild.nodeValue='OZU COMPANY';brand.setAttribute('aria-label','大洲カンパニー（OZU COMPANY）')}
  if(nav){
    nav.innerHTML='<a href="'+TOPURL+'#about"><img src="../assets/hd-about.png" alt="">大洲カンパニーとは</a><a href="'+TOPURL+'#can"><img src="../assets/hd-can.png" alt="">できること</a><a href="'+TOPURL+'#p555"><img src="../assets/hd-project.png" alt="">プロジェクト</a>';
  }
  if(ocr&&!ocr.querySelector('.oc-ct')){var ct=document.createElement('a');ct.className='oc-ct';ct.href='https://docs.google.com/forms/d/e/1FAIpQLSdtpcD2AVIDRpnaTf-ipNMQFQNbYWm8xONBHPD3l1qbrl_pMA/viewform?usp=dialog';ct.target='_blank';ct.rel='noopener';ct.textContent='お問い合わせ';ocr.insertBefore(ct,ocr.firstChild)}
  document.querySelectorAll('.oc-mnav a').forEach(function(a){if(a.textContent.trim()==='OZU 555 PROJECT')a.textContent='プロジェクト'});
  /* 重なっているページ内リンクを減らす（削除したものは「6ページ_削除したリンク.md」に記録） */
  var page=(location.pathname.match(/\/(discover|machibito|guide|work|data|seido)\//)||[])[1];
  function drop(el){if(!el)return;var li=el.closest('li');var t=li||el;var ul=t.parentElement;t.remove();if(ul&&ul.matches('ul,ol')&&!ul.querySelector('li'))ul.remove()}
  function q(s){return document.querySelector(s)}
  function qa(s){return [].slice.call(document.querySelectorAll(s))}
  if(page==='guide'){
    var come=q('#come');if(come){var n=come.nextElementSibling;while(n&&!n.matches('.sh,.ghead,section')){var nx=n.nextElementSibling;n.remove();n=nx}come.remove()}
    qa('.duo').forEach(function(e){e.remove()});
    qa('a[href="../work/#shisatsu"]').forEach(drop);
    qa('a[href="../data/#past"],a[href="../data/#done"]').forEach(drop);
  }
  if(page==='work'){
    qa('a.btn2[href="../data/#past"]').forEach(drop);
    qa('.sec').forEach(function(s){if(/来る前に、あわせて見る/.test(s.textContent)){qa('a.read').forEach(function(a){a.remove()});s.remove()}});
  }
  if(page==='data'){qa('.nexts').forEach(function(e){e.remove()})}
  if(page==='seido'){
    qa('a[href="../discover/#stay"]').forEach(drop);
    qa('a[href="../guide/#now"]').slice(1).forEach(drop);
    qa('a[href="../discover/"]').slice(1).forEach(drop);
    qa('a.uc.solo').forEach(function(e){e.remove()});
    qa('a[href="../data/#done"],a[href="../machibito/#g-shop"]').forEach(drop);
  }
  /* 見出しを失った面（中身が出典だけ等）は面をやめる */
  qa('.oc-band').forEach(function(b){if(!b.querySelector('.sec,.rowh,.sh,.chh,.ghead')){while(b.firstChild)b.parentNode.insertBefore(b.firstChild,b);b.remove()}});
  /* リンク・ボタンの中の矢印の記号（→ ＞ ↗ ↓ など）はすべて消す。後から作られる行事カードなども含む */
  var ARW=/\s*[→＞>↗↓›»▶➡⇒]\s*/g;
  function arrows(root){
    var tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),t;
    while((t=tw.nextNode())){
      var el=t.parentNode;if(!el||el.closest('script,style'))continue;
      if(el.closest('a,button,summary,.go,.sr,.nx,.o,.cnt')&&!el.closest('.oc-arw')){var v=t.nodeValue.replace(ARW,function(m){return /^\s/.test(m)&&/\s$/.test(m)?' ':''});if(v!==t.nodeValue)t.nodeValue=v}
    }
  }
  arrows(document.body);
  new MutationObserver(function(ms){ms.forEach(function(m){m.addedNodes.forEach(function(n){if(n.nodeType===1)arrows(n);else if(n.nodeType===3&&n.parentNode)arrows(n.parentNode)})})}).observe(document.body,{childList:true,subtree:true});
  /* まちびと：OZU STORIES の案内はなし */
  if(page==='machibito'){qa('.mc').forEach(function(b){if(/OZU STORIES/.test(b.textContent))b.remove()});qa('a,div,section').forEach(function(e){if(e.children.length<8&&/^\s*OZU STORIES/.test((e.querySelector('b,h3,h4,p')||{}).textContent||'')&&/紡ぎびと/.test(e.textContent))e.remove()})}
  /* つながる制度：移り住むときに使える補助は、行ごとに市の補助の一覧へリンク */
  if(page==='seido'){var al=document.querySelector('a.ext[href*="22872"]');var href=al?al.href:'https://www.city.ozu.ehime.jp/soshiki/chiikishinkou/22872.html';
    qa('ul.aid > li').forEach(function(li){if(li.querySelector('a'))return;var a=document.createElement('a');a.className='oc-aid';a.href=href;a.target='_blank';a.rel='noopener';while(li.firstChild)a.appendChild(li.firstChild);li.appendChild(a)})}
  /* ボタンは必ず1行に収める（入りきらないときは文字を小さく） */
  function fit(){qa('.main,.apply,.btn2,a.more,a.read,a.sl,a.sub-lk,.lk a,a.ext,a.tel,a.down,a.tolink,.cbtn a,details > summary,.oc-ways .oc-totop').forEach(function(b){
    b.style.fontSize='';var fs=parseFloat(getComputedStyle(b).fontSize),n=0;
    while(b.scrollWidth>b.clientWidth+1&&fs>10.5&&n<14){fs-=.5;b.style.setProperty('font-size',fs+'px','important');n++}
  })}
  fit();addEventListener('resize',fit);if(document.fonts)document.fonts.ready.then(fit);
  /* 文言：まちびとファイルの「つくる」→「つくりて」 */
  if(/\/machibito\//.test(location.pathname)){
    var w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),n;
    while((n=w.nextNode())){if(n.nodeValue.trim()==='つくる')n.nodeValue=n.nodeValue.replace('つくる','つくりて')}
  }
  /* リンクの箱にホバー用の印 */
  document.querySelectorAll('a[href],button.mc').forEach(function(a){
    if(a.closest('.oc-hd,.oc-foot,.oc-ways,.page-index,.gnav'))return;
    var d=getComputedStyle(a).display;
    if(d!=='inline'&&a.offsetWidth>140&&a.offsetHeight>56)a.classList.add('oc-box');
  });
  /* 横に動くカードに左右の矢印（PCだけ表示） */
  document.querySelectorAll('.rail,.mcar,.car').forEach(ocCar);
  machibitoFeed();
  /* ディスカバー：カレンダーと行事を横並びの箱に入れ、日付はポップアップで見せる */
  var cal=document.querySelector('.cal'),soon=document.getElementById('tdySoon');
  if(cal&&soon){
    var row=document.createElement('div');row.className='oc-calrow';cal.parentNode.insertBefore(row,cal);row.appendChild(cal);row.appendChild(soon);
    var pop=document.createElement('div');pop.className='oc-pop';pop.hidden=true;pop.setAttribute('role','dialog');pop.setAttribute('aria-modal','true');
    pop.innerHTML='<div class="oc-pin"><button type="button" class="oc-x" aria-label="とじる">×</button><h4></h4><div class="oc-body"></div></div>';
    document.body.appendChild(pop);
    var close=function(){pop.hidden=true};
    pop.addEventListener('click',function(e){if(e.target===pop||e.target.closest('.oc-x'))close()});
    addEventListener('keydown',function(e){if(e.key==='Escape')close()});
    document.addEventListener('click',function(e){
      var b=e.target.closest('.cal .d.has');if(!b)return;
      e.preventDefault();e.stopPropagation();
      var key=(b.dataset.go||'').replace('ev-',''),first=document.getElementById('ev-'+key),evs=[];
      if(first){evs.push(first);var nx=first.nextElementSibling,t=first.querySelector('.db');
        while(nx&&nx.classList.contains('ev')&&!nx.id){var u=nx.querySelector('.db');if(t&&u&&t.textContent===u.textContent){evs.push(nx);nx=nx.nextElementSibling}else break}}
      var p=key.split('-');pop.querySelector('h4').textContent=(+p[1])+'月'+(+p[2])+'日に始まる行事';
      var body=pop.querySelector('.oc-body');body.innerHTML='';
      evs.forEach(function(v){var c=v.cloneNode(true);c.removeAttribute('id');body.appendChild(c)});
      pop.hidden=false;pop.querySelector('.oc-x').focus();
    },true);
  }
});
})();
