/* 大洲カンパニー 6ページの共通の動き（矢印スライド・カレンダーのポップアップ・ホバー・文言） */
(function(){
function ready(f){document.readyState!=='loading'?f():document.addEventListener('DOMContentLoaded',f)}
/* 台帳から自動で載せる。
   WEB_FEED_URL … 大洲カンパニーWEB 掲載台帳（ディスカバー大洲・まちびと・関わり方ガイドを1つで管理）の Code.gs（tools/web-feed.gs）の …/exec
   空のあいだは何もしない（HTMLに書いてある今の内容が出る）。
   ローカル確認：?feedtest=（JSONのURL）で差し替えられる */
var WEB_FEED_URL='https://ozu-company.pages.dev/api/feed';/* 台帳の「サイト公開 → 公開する」で Cloudflare に置いた内容を読む（tools/publish.gs） */
var FEED_URL=WEB_FEED_URL;
function feedUrl(view){var t=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&new URLSearchParams(location.search).get('feedtest');if(t)return t;return WEB_FEED_URL?WEB_FEED_URL+(WEB_FEED_URL.indexOf('?')<0?'?':'&')+'view='+view:''}
function escH(t){var d=document.createElement('div');d.textContent=t==null?'':String(t);return d.innerHTML}
/* 台帳の読み込み：前回読んだ内容をすぐ出し、新しい内容が届いたら（変わっていれば）出し直す */
/* 季節の見どころのくわしい内容（ポップアップ） */
function ozPopBox(){
  var d=document.getElementById('ozpop');
  if(!d){d=document.createElement('div');d.id='ozpop';d.className='ozpop';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');document.body.appendChild(d);
    var close=function(){d.hidden=true;document.documentElement.classList.remove('ozpop-open')};
    d.addEventListener('click',function(e){if(e.target===d||e.target.closest('.x'))close()});
    document.addEventListener('keydown',function(e){if(e.key==='Escape')close()})}
  return d}
/* 開いている間は後ろのページを動かさない（暗い背景が画面全体にかかったままにする） */
function ozPopShow(d){d.hidden=false;document.documentElement.classList.add('ozpop-open')}
function ozPop(inner){var d=ozPopBox();d.innerHTML='<div class="box">'+inner+'<button type="button" class="x" aria-label="閉じる">×</button></div>';ozPopShow(d)}
function ozSeasonPop(k){
  var it=(window.ozSeason||[])[k];if(!it)return;var esc=escH;
  var d=ozPopBox();
  d.innerHTML='<div class="box">'+(it.photo?'<img src="'+esc(it.photo)+'" alt="'+esc(it.cap||it.name)+'">':'')+'<div class="in"><p class="mm">'+it.m+'月'+(it.end?'〜'+it.end+'月':'')+(it.when?'　'+esc(it.when):'')+'</p><h3>'+esc(it.name)+(it.chip?'<span class="chip">'+esc(it.chip)+'</span>':'')+'</h3>'+(it.note?'<p>'+esc(it.note)+'</p>':'')+(it.url?'<a class="lk" href="'+esc(it.url)+'" target="_blank" rel="noopener">'+esc(it.label||'公式')+' ↗</a>':'')+'</div><button type="button" class="x" aria-label="閉じる">×</button></div>';
  ozPopShow(d);
}
function getFeed(url,cb){
  var key='ocfeed:'+url,old=null;
  try{old=localStorage.getItem(key);if(old)cb(JSON.parse(old))}catch(e){old=null}
  fetch(url,{cache:'no-store'}).then(function(r){return r.text()}).then(function(t){
    var d=JSON.parse(t);if(!d||d.error)return;/* 読めなかったときは、前回の内容（なければページの元の内容）のまま */
    var cmp=t.replace(/"updated":"[^"]*"/,'');
    if(old&&old.replace(/"updated":"[^"]*"/,'')===cmp)return;
    try{localStorage.setItem(key,t)}catch(e){}
    cb(d);
  }).catch(function(){});
}
function guideFeed(){
  var url=feedUrl('guide');
  if(!url||!/\/guide\//.test(location.pathname))return;
  var esc=escH;
  var chipCls={'受付中':'go','日程待ち':'ol','募集は終了':'done'};
  getFeed(url,function(data){
    var items=(data&&data.items)||[];if(!items.length)return;
    var sh=document.getElementById('now'),ps=document.getElementById('past');
    var rail=ps&&ps.parentElement.querySelector('#past ~ .oc-car .rail, #past ~ .rail');
    /* 台帳に移した今の中身を外して、台帳の内容で並べ直す */
    if(sh){[].slice.call(document.querySelectorAll('article.op.oc-fed')).forEach(function(a){a.remove()});var n=sh.nextElementSibling;if(n&&n.matches('p.note'))n=n.nextElementSibling;while(n&&n.matches('article.op')){var x=n.nextElementSibling;n.remove();n=x}}
    if(rail)rail.innerHTML='';
    var chips=function(it){return '<span class="chip '+(chipCls[it.status]||'ol')+'">'+esc(it.status)+'</span>'+(it.tags||[]).map(function(t){return '<span class="chip ol">'+esc(t)+'</span>'}).join('')};
    var op=function(it){
      var meta=[['いつ',it.when],['どこで',it.where],['費用',it.fee],['募集元',it.by]].filter(function(m){return m[1]}).map(function(m){return '<li><b>'+m[0]+'</b><span>'+esc(m[1])+'</span></li>'}).join('');
      var art=document.createElement('article');art.className='op oc-fed'+(it.place==='通年'?' oc-year':'');art.dataset.id=it.id||'';
      art.innerHTML='<div>'+chips(it)+(it.place==='通年'?'<span class="chip ol">通年</span>':'')+'</div><h4>'+esc(it.title)+'</h4>'+(it.desc?'<p>'+esc(it.desc)+'</p>':'')+(meta?'<ul class="meta">'+meta+'</ul>':'')+(it.url?'<a class="apply" href="'+esc(it.url)+'" target="_blank" rel="noopener"><span>'+'詳しくはこちら'+'</span></a>':'');
      return art};
    /* いま参加できること：単発（締切の近い順）→ 通年 */
    var td=new Date(Date.now()+9*36e5).toISOString().slice(0,10);items.forEach(function(i){if(i.place==='いま'&&i.until&&i.until<td){i.place='これまで';i.status='募集は終了'}});/* 公開したあとに締切を過ぎたもの */
    var now=items.filter(function(i){return i.place==='いま'}).sort(function(a,b){return (a.deadline||a.start||'9')<(b.deadline||b.start||'9')?-1:1});
    var year=items.filter(function(i){return i.place==='通年'});
    if(sh){var last=sh,nt=sh.nextElementSibling;if(nt&&nt.matches('p.note'))last=nt;
      now.concat(year).forEach(function(it){var a=op(it);last.after(a);last=a});
      var c=sh.querySelector('small');if(c)c.textContent=(now.length+year.length)+'件'}
    /* これまでにあった手伝い */
    /* 押すとポップアップで写真と説明を出す（旧 ozu-company.com の募集ページはドメインの切り替えで切れるのでリンクを出さない） */
    var past=items.filter(function(i){return i.place==='これまで'});
    if(rail)past.forEach(function(it,k){
      var a=document.createElement('div');a.className='rc'+(it.photo?' sm':' np')+' oc-fed oc-past';a.dataset.k=k;a.setAttribute('role','button');a.tabIndex=0;
      a.innerHTML=(it.photo?'<div class="ph"><img src="'+esc(it.photo)+'" alt="'+esc(it.title)+'" loading="lazy"></div>':'')+(it.when?'<p class="when">'+esc(it.when)+'</p>':'')+'<h4>'+esc(it.title)+'</h4>'+(it.desc?'<p>'+esc(it.desc)+'</p>':'')+'<span class="go">くわしく</span>';
      rail.appendChild(a)});
    if(rail&&!rail._pastBound){rail._pastBound=1;
      var openPast=function(e){var c=e.target.closest('.oc-past');if(!c||(e.type==='keydown'&&e.key!=='Enter'))return;var it=(rail._past||[])[c.dataset.k];if(!it)return;
        var u=it.url&&!/\/\/(www\.)?ozu-company\.com\//.test(it.url)?it.url:'';
        ozPop((it.photo?'<img src="'+esc(it.photo)+'" alt="'+esc(it.title)+'">':'')+'<div class="in">'+(it.when?'<p class="mm">'+esc(it.when)+'</p>':'')+'<h3>'+esc(it.title)+'</h3>'+(it.desc?'<p>'+esc(it.desc)+'</p>':'')+(it.fee?'<p class="mm" style="margin-top:10px">'+esc(it.fee)+'</p>':'')+(u?'<a class="lk" href="'+esc(u)+'" target="_blank" rel="noopener">当時の募集ページ ↗</a>':'')+'</div>')};
      rail.addEventListener('click',openPast);rail.addEventListener('keydown',openPast)}
    if(rail)rail._past=past;
    if(rail){if(rail._mbBuild)rail._mbBuild();rail.dispatchEvent(new Event('scroll'))}
  });
}
/* まちびとファイル：4つの分類で出す */
var MB_SEC={
  '店や宿を営む人':{id:'g-shop',sub:'町家の店・宿・カフェ',lead:'町家を直して開いた店と宿。多くは、この10年で城下町に入ってきた人たちです。',idx:'店や宿'},
  'ものをつくる人':{id:'g-maker',sub:'菓子・酒・ビール・木工・農業・養蚕',lead:'大洲の素材で、ものをつくっている人たち。',idx:'つくる'},
  '行事・文化を受け継ぐ人':{id:'g-culture',sub:'鵜飼・鉄砲隊・神楽・まち歩きの案内',lead:'鵜飼、鉄砲隊、神楽。季節の行事を受け継いでいる人たち。',idx:'行事'},
  '地域を動かす人':{id:'g-maker2',sub:'空き家の再生・地域の会・行政・発信',lead:'空き家を直し、地域の会をつくり、まちの外へ伝えている人たち。',idx:'まち'}
};
var MB_AREAS=['城下町（肱南）','大洲地区（城下町の外）','長浜（海）','肱川・河辺（山）','そのほかの市内'];
var PIN='<svg class="pin" viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.5a4.6 4.6 0 0 0-4.6 4.6c0 3.4 4.6 8.4 4.6 8.4s4.6-5 4.6-8.4A4.6 4.6 0 0 0 8 1.5zm0 6.3a1.7 1.7 0 1 1 0-3.4 1.7 1.7 0 0 1 0 3.4z"/></svg>';
/* ディスカバー大洲：行事（①②）・泊まる歩く体験する（③）・毎月毎週（④）・季節の見どころ（⑤）を台帳から。
   読めなかったときは、ページに書いてある内容のまま */
function eventsFeed(){
  if(!/\/discover\//.test(location.pathname))return;
  var url=(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)&&new URLSearchParams(location.search).get('evtest'))||feedUrl('discover');
  if(!url)return;
  var esc=escH;
  getFeed(url,function(d){
    if(!d)return;
    if(Array.isArray(d.events)&&typeof window.ozRenderEvents==='function')window.ozRenderEvents(d);
    var st=document.getElementById('stay'),rail=st&&st.closest('.oc-band,.wrap').querySelector('.rail');
    if(rail&&d.stay&&d.stay.length){
      rail.innerHTML=d.stay.map(function(s){return '<a class="rc" href="'+esc(s.url||'#')+'" target="_blank" rel="noopener"><div class="ph">'+(s.photo?'<img src="'+esc(s.photo)+'" alt="'+esc(s.title)+'" loading="lazy">':'')+'</div><div class="bd"><h3>'+esc(s.title)+'</h3><p>'+esc(s.note)+'</p><span class="go">'+esc(s.label||'公式')+'</span></div></a>'}).join('');
      var c=st.querySelector('.cnt');if(c)c.textContent=d.stay.length+'件';if(rail._mbBuild)rail._mbBuild();rail.dispatchEvent(new Event('scroll'))}
    var mo=document.getElementById('monthly');
    if(mo&&d.monthly&&d.monthly.length){
      var box=mo.closest('.oc-band')||mo.parentNode;
      [].slice.call(box.querySelectorAll('.card')).forEach(function(a){a.remove()});
      var last=mo;d.monthly.forEach(function(m){
        var a=document.createElement(m.url?'a':'div');a.className='card';if(m.url){a.href=m.url;a.target='_blank';a.rel='noopener'}
        a.innerHTML='<div class="th">'+(m.photo?'<img src="'+esc(m.photo)+'" alt="" loading="lazy">':'')+'</div><div class="bd"><h3>'+esc(m.title)+'</h3>'+(m.when?'<p class="nx">'+esc(m.when)+'</p>':'')+'<p>'+esc(m.note)+'</p>'+(m.url?'<span class="go">くわしく</span>':'')+'</div>';
        last.after(a);last=a})}
    var car=document.getElementById('mcar');
    if(car&&d.seasons&&d.seasons.length){
      var EN=['','JANUARY','FEBRUARY','MARCH','APRIL','MAY','JUNE','JULY','AUGUST','SEPTEMBER','OCTOBER','NOVEMBER','DECEMBER'];
      var cm=new Date().getMonth()+1;
      var ss=d.seasons.slice().sort(function(a,b){return ((a.m-cm+12)%12)-((b.m-cm+12)%12)});
      /* 月ごとに1列（列の幅＝カード1枚）。上に月の帯、その下にその月の見どころを縦に。
         月をまたぐもの（終わりの月あり）は、月の列の下に、またぐ月の幅で横長に */
      var order=[];for(var q=0;q<12;q++)order.push((cm-1+q)%12+1);
      var col=function(m){return order.indexOf(m)+1};
      var all=[];d.seasons.forEach(function(s){s.items.forEach(function(it){it.m=s.m;it.photo=it.photo||s.photo;it.cap=it.cap||s.cap;all.push(it)})});
      window.ozSeason=all;
      var cardH=function(it,k,wide){return '<button type="button" class="sc'+(wide?' wide':'')+'" data-k="'+k+'"><span class="ph">'+(it.photo?'<img src="'+esc(it.photo)+'" alt="'+esc(it.cap||it.name)+'" loading="lazy">':'')+'</span><span class="t">'+esc(it.name)+'</span></button>'};
      /* ループ：12か月を3周ぶん並べ、まん中の周から見せる。端に近づいたら1周ぶん戻す（見た目は変わらない）。
         月をまたぐもの（11月〜2月など）は、次の周の列にそのままはみ出して描く */
      var h='',N=3,place=[];
      for(var c=0;c<N;c++){var off=c*12;
        order.forEach(function(m){h+='<p class="mlab'+(m===cm?' now':'')+'" data-c="'+c+'" style="grid-column:'+(col(m)+off)+';grid-row:1">'+m+'月</p>'});
        all.forEach(function(it,k){var a=col(it.m)+off,len=it.end?(it.end-it.m+12)%12+1:1;place.push({it:it,k:k,a:a,b:Math.min(a+len,N*12+1)})});
      }
      /* なるべく上に詰める：左の列から順に、入る中でいちばん上の段に置く（長いものを先に） */
      place.sort(function(x,y){return x.a-y.a||(y.b-y.a)-(x.b-x.a)});
      var occ={};
      place.forEach(function(p){var r=2;for(;;r++){var ok=true;for(var q=p.a;q<p.b;q++)if(occ[r+':'+q]){ok=false;break}if(ok)break}
        for(var q2=p.a;q2<p.b;q2++)occ[r+':'+q2]=1;
        h+='<div class="mcell" style="grid-column:'+p.a+' / '+p.b+';grid-row:'+r+'">'+cardH(p.it,p.k,p.b-p.a>1)+'</div>'});
      car.innerHTML='<div class="sgrid" style="grid-template-columns:repeat('+(N*12)+',var(--mw,240px))">'+h+'</div>';
      if(!car.dataset.pop){car.dataset.pop=1;car.addEventListener('click',function(ev){var b=ev.target.closest('.sc');if(b)ozSeasonPop(+b.dataset.k)})}
      /* 高さを測って、各列のすぐ下に詰める（4pxきざみの細かい段に置く） */
      var pack=function(){var U=4,G=14,H={};
        [].slice.call(car.querySelectorAll('.mcell')).forEach(function(el){
          var m=el.style.gridColumn.match(/(\d+)\s*\/\s*(\d+)/);if(!m)return;var a=+m[1],b=+m[2],top=0,q;
          for(q=a;q<b;q++)top=Math.max(top,H[q]||0);
          var span=Math.ceil((el.firstChild.offsetHeight+G)/U);
          el.style.gridRow=(2+top)+' / span '+span;for(q=a;q<b;q++)H[q]=top+span})};
      pack();if(!car.dataset.pk){car.dataset.pk=1;addEventListener('resize',function(){clearTimeout(car._pk);car._pk=setTimeout(pack,150)})}
      var cyc=function(){var a=car.querySelector('.mlab[data-c="0"]'),b=car.querySelector('.mlab[data-c="1"]');return a&&b?b.offsetLeft-a.offsetLeft:0};
      requestAnimationFrame(function(){car.style.scrollSnapType='none';car.scrollLeft=cyc();car.style.scrollSnapType='';car.dispatchEvent(new Event('scroll'))});
      if(!car.dataset.loop){car.dataset.loop=1;var t;car.addEventListener('scroll',function(){clearTimeout(t);t=setTimeout(function(){var w=cyc();if(!w)return;
        if(car.scrollLeft<w*0.5||car.scrollLeft>w*1.5){car.style.scrollSnapType='none';car.scrollLeft+=car.scrollLeft<w*0.5?w:-w;car.style.scrollSnapType=''}},120)},{passive:true})}
    }
  });
}
function machibitoFeed(){
  var url=feedUrl('machibito')||'people.json';/* WEB_FEED_URL が空のあいだは、書き出した machibito/people.json を読む */
  if(!/\/machibito\//.test(location.pathname))return;
  /* 古い内容（ページに書いてある内容・前回の内容）を一瞬出さないよう、最新を待ってから出す。
     2.5秒たっても届かないときは前回の内容、それもなければページの元の内容を出す */
  var de=document.documentElement,show=function(){de.classList.remove('mb-wait')};
  var key='ocfeed:'+url,cache=null,done=false,last='';
  try{cache=JSON.parse(localStorage.getItem(key)||'null')}catch(e){cache=null}
  var use=function(data){
    var ps=(data&&data.people)||[];
    if(ps.length){var sig=JSON.stringify(ps);if(sig!==last){last=sig;
      var AL={'まちを動かす人':'地域を動かす人','大洲で新しく始めた人':'地域を動かす人','行事を受け継ぐ人':'行事・文化を受け継ぐ人'};
      ps.forEach(function(p,i){if(AL[p.section])p.section=AL[p.section];if(!p.closed)p.closed=[];if(!p.id)p.id='mb'+(i+1)});
      renderMachibito(ps)}}
    show();
  };
  var fallback=function(){if(done)return;done=true;clearTimeout(t);if(cache)use(cache);else show()};
  var t=setTimeout(fallback,2500);
  fetch(url,{cache:'no-store'}).then(function(r){return r.text()}).then(function(tx){
    var d=JSON.parse(tx);if(!d||d.error||!(d.people||[]).length)return fallback();
    try{localStorage.setItem(key,tx)}catch(e){}
    done=true;clearTimeout(t);use(d);
  }).catch(fallback);
}
function renderMachibito(ps){
  ps=ps.filter(function(p){return !/OZU STORIES/.test(p.role+p.name)});/* OZU STORIES の案内は出さない */
  var esc=function(t){var d=document.createElement('div');d.textContent=t==null?'':String(t);return d.innerHTML};
  var img=function(u){var m=String(u||'').match(/^https:\/\/ozu555-linesite\.[^/]+\/_s\/[^/]+\/(pages\/.+)$/);return m?'../'+m[1]:u};
  var who=function(p){return p.name?p.name+'さん':p.role};
  var meet=document.querySelector('.wrap > .next')||document.querySelector('.next');if(!meet)return;
  var meetBand=meet.closest('.oc-band')||meet;
  var parent=meetBand.parentNode;
  /* 今の人の節（1〜5）を外す */
  [].slice.call(document.querySelectorAll('.rowh[id^="g-"]')).forEach(function(h){
    var band=h.closest('.oc-band');
    if(band&&band!==meetBand){band.remove();return}
    var n=h.nextElementSibling;while(n&&!n.matches('.rowh,.sec,#todayw')){var x=n.nextElementSibling;n.remove();n=x}h.remove();
  });
  /* セクションごとに */
  var bands=[],k=0;
  Object.keys(MB_SEC).forEach(function(sec){
    var list=ps.filter(function(p){return p.section===sec});if(!list.length)return;
    var m=MB_SEC[sec];k++;
    var band=document.createElement('section');band.className='oc-band mb-sec'+((k%2)?' alt':'');band.dataset.sec=sec;
    var cards=list.map(function(p){
      var ph=img(p.photo);
      return '<button class="mc" type="button" data-id="'+esc(p.id)+'" data-area="'+esc(p.area)+'"><div class="ph">'+(ph?'<img src="'+esc(ph)+'" alt="" loading="lazy">':'<span class="nb">'+esc(p.name||p.role)+'</span>')+'</div>'+
        (p.name?'<p class="n">'+esc(p.name)+'<small>さん</small></p><p class="r">'+esc(p.role)+'</p>':'<p class="n">'+esc(p.role)+'</p>')+
        '</button>';
    }).join('');
    band.innerHTML='<div class="rowh" id="'+m.id+'"><h3><span class="no">'+k+'</span>'+esc(sec)+'</h3><span class="mb-n">'+list.length+'組</span></div><p class="rowl">'+esc(m.lead)+'</p><div class="car">'+cards+'</div>';
    bands.push(band);
  });
  var first=bands[0];
  bands.forEach(function(b){parent.insertBefore(b,meetBand)});
  /* いちばん上と下の帯は、メインビジュアル・フッターまで切らずにつなげる（斜めにしない） */
  if(bands.length){bands[0].classList.add('mb-first');bands[bands.length-1].classList.add('mb-last')}
  /* 上のメニューと「このページの中」 */
  var jump=document.getElementById('jump');
  if(jump)jump.innerHTML=Object.keys(MB_SEC).filter(function(s){return ps.some(function(p){return p.section===s})}).map(function(s){
    var p=ps.filter(function(q){return q.section===s&&q.photo})[0];
    return '<li><a href="#'+MB_SEC[s].id+'">'+(p?'<img src="'+esc(img(p.photo))+'" alt="">':'')+'<span><b>'+esc(s)+'</b><small>'+esc(MB_SEC[s].sub)+'</small></span><i>↓</i></a></li>'}).join('');
  var pidx=document.getElementById('pidx');
  if(pidx){var nn=0;pidx.innerHTML=bands.map(function(b){var m=MB_SEC[b.dataset.sec];return '<a href="#'+m.id+'"><i>'+(++nn)+'</i>'+esc(m.idx)+'</a>'}).join('')}
  /* 話のシート（openP で開く。他のページからの #p1 などもそのまま使える） */
  ps.forEach(function(p){
    var old=document.getElementById(p.id);if(old&&old.classList.contains('sheet'))old.remove();
    var s=document.createElement('div');s.className='sheet';s.id=p.id;s.setAttribute('role','dialog');s.setAttribute('aria-modal','true');s.setAttribute('aria-label',who(p));
    var body=(p.long||'').split(/\n\s*\n/).filter(String).map(function(t){return '<p class="s">'+esc(t)+'</p>'}).join('');
    s.innerHTML='<div class="bar"><span>まちびとファイル</span><button class="x" type="button" onclick="closeP()">閉じる ×</button></div>'+
      (p.photo?'<img src="'+esc(img(p.photo))+'" alt="'+esc(who(p))+'">':'')+'<div class="in">'+(p.name?'<p class="r">'+esc(p.role)+'</p><h2>'+esc(who(p))+'</h2>':'<h2>'+esc(p.role)+'</h2>')+
      (p.quote?'<p class="c">「'+esc(p.quote)+'」</p>':'')+body+
      (p.place?'<p class="w">'+PIN+'会える場所：'+esc(p.place)+'</p>':'')+
      ((p.links||[]).length?'<ul class="mb-links">'+p.links.map(function(l){return '<li><a href="'+esc(l.url)+'" target="_blank" rel="noopener">'+esc(l.text||l.url)+' ↗</a></li>'}).join('')+'</ul>':'')+
      '<button class="back" type="button" onclick="closeP()">一覧に戻る</button></div>';
    document.body.appendChild(s);
  });
  document.addEventListener('click',function(e){var c=e.target.closest('.mb-sec .mc');if(c&&window.openP)openP(c.dataset.id)});
  /* 営業時間の列はやめたので「きょう開いている店」は出さない */
  var tw=document.getElementById('todayw');if(tw)tw.remove();
  bands.forEach(function(b){b.querySelectorAll('.car').forEach(ocCar)});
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
  /* まちびと・泊まる歩く体験する・これまでにあった手伝い：3枚＋左右に薄いカード、自動送り */
  var band=r.closest('.oc-band');
  if(r.closest('.mb-sec')||(r.classList.contains('rail')&&band&&band.querySelector('#stay'))||box.matches('#past ~ .oc-car')||(band&&band.querySelector('#jirei')&&r.classList.contains('car')))return mbLoop(box,r,p,x);
  if(r.id==='mcar')return mcarWide(box,r,p,x);
  function step(){return Math.max(240,r.clientWidth*0.8)}
  p.onclick=function(){r.scrollBy({left:-step(),behavior:'smooth'})};
  x.onclick=function(){r.scrollBy({left:step(),behavior:'smooth'})};
  function upd(){p.disabled=r.scrollLeft<40;x.disabled=r.scrollLeft+r.clientWidth>=r.scrollWidth-40;p.style.visibility=p.disabled?'hidden':'';x.style.visibility=x.disabled?'hidden':''}
  r.addEventListener('scroll',upd,{passive:true});addEventListener('resize',upd);setTimeout(upd,400);upd();
}
/* 拡大表示（zoom）の中でも画面の左端・横幅を正しく合わせるための倍率 */
function ocZoom(el){var w=el.getBoundingClientRect().width,o=el.offsetWidth;return o>0&&w>0?w/o:1}
/* 3枚（タブレット2枚・スマホ1枚）を見せ、左右に次のカードを半分の大きさで薄く出す。端まで行くと反対側につながる。
   4枚以上のときだけ送れる。中身が差し替わったら r._mbBuild() で作り直す */
function mbLoop(box,r,p,x){
  var items=[],L=0,K=6,i=0,n=3,cw=0,gap=24,busy=false,all=[],loop=false,area=0,left=0;
  var view=document.createElement('div');view.className='mbv';r.parentNode.insertBefore(view,r);view.appendChild(r);
  r.classList.add('loop');
  function build(){
    [].slice.call(r.querySelectorAll(':scope > .cl')).forEach(function(c){c.remove()});
    items=[].slice.call(r.children);L=items.length;i=0;
    if(L>1){
      for(var j=K;j>=1;j--){var c=items[((-j)%L+L)%L].cloneNode(true);c.classList.add('cl');c.setAttribute('aria-hidden','true');c.tabIndex=-1;r.insertBefore(c,items[0])}
      for(j=0;j<K;j++){c=items[j%L].cloneNode(true);c.classList.add('cl');c.setAttribute('aria-hidden','true');c.tabIndex=-1;r.appendChild(c)}
    }
    all=[].slice.call(r.children);lay();
  }
  function put(anim){
    r.style.transition=anim?'transform .6s cubic-bezier(.3,.7,.3,1)':'none';
    r.classList.toggle('nt',!anim); /* つなぎ目で戻すときは、カードの拡大・縮小も一瞬で */
    var k=(loop?K:0)+i,s=(L>1?K:0)+i; /* k：見えている並びでの位置、s：複製を含めた並びでの位置 */
    r.style.transform='translateX('+(left-k*(cw+gap))+'px)';
    all.forEach(function(c,m){var on=m>=s&&m<s+n;c.classList.toggle('dim',!on);c.classList.toggle('dl',m<s);c.classList.toggle('dr',m>=s+n);
      /* 半分の大きさのカードどうしの間があかないよう、外側のカードほど内側へ寄せる */
      var d=m<s?s-m-1:m>=s+n?-(m-s-n):0;c.style.setProperty('--sh',(d*cw/2)+'px')});
    if(!anim)void r.offsetWidth;
  }
  function lay(){
    var z=ocZoom(box),vw=document.documentElement.clientWidth,bl=box.getBoundingClientRect().left/z,bw=box.clientWidth,vwc=vw/z;
    n=vw>=900?3:vw>=600?2:1;gap=vw>=900?24:14;
    loop=L>=4; /* 左右に送れるのは4枚以上のときだけ。3枚以下は全部を一度に並べる */
    if(!loop&&L>n)n=Math.max(L,1);
    area=n===1&&loop?Math.min(bw,vwc*0.74):bw;left=n===1&&loop?(vwc-area)/2:bl;
    cw=(area-gap*(n-1))/n;
    view.style.width=vwc+'px';view.style.marginLeft=(-bl)+'px';
    r.style.setProperty('--cw',cw+'px');r.style.gap=gap+'px';
    /* CSSで間隔が上書きされていても、実際の間隔で位置を計算する（中央からずれないように） */
    var rg=parseFloat(getComputedStyle(r).columnGap);if(rg>=0&&rg!==gap){gap=rg;cw=(area-gap*(n-1))/n;r.style.setProperty('--cw',cw+'px')}
    if(!loop)i=0; /* 3枚以下は左ぞろえ */
    p.style.visibility=x.style.visibility=loop?'':'hidden';
    r.classList.toggle('looping',loop);
    put(false);
  }
  function go(d){
    if(!loop||busy)return;busy=true;i+=d;put(true);
    setTimeout(function(){if(i<0||i>=L){i=((i%L)+L)%L;put(false)}busy=false},620);
  }
  p.onclick=function(){go(-1)};x.onclick=function(){go(1)};
  /* 指やマウスでずらす */
  var sx=null,dx=0,moved=false;
  r.addEventListener('pointerdown',function(e){if(!loop||busy)return;sx=e.clientX;dx=0;moved=false});
  addEventListener('pointermove',function(e){if(sx===null)return;dx=(e.clientX-sx)/ocZoom(box);if(Math.abs(dx)>6){moved=true;r.style.transition='none';r.style.transform='translateX('+(left-((loop?K:0)+i)*(cw+gap)+dx)+'px)'}});
  addEventListener('pointerup',function(){if(sx===null)return;sx=null;if(!moved)return;
    var s=Math.round(-dx/(cw+gap));if(!s&&Math.abs(dx)>40)s=dx<0?1:-1;s=Math.max(-n,Math.min(n,s));
    if(s){busy=false;i+=s;put(true);setTimeout(function(){if(i<0||i>=L){i=((i%L)+L)%L;put(false)}},620)}else put(true)});
  /* 薄いカードを押したら、そちらへ動く。ずらした直後のクリックは無視 */
  r.addEventListener('click',function(e){
    if(moved){e.stopPropagation();e.preventDefault();moved=false;return}
    var c=e.target;while(c&&c.parentNode!==r)c=c.parentNode;if(!c||!c.classList.contains('dim'))return;
    e.stopPropagation();e.preventDefault();go(all.indexOf(c)<(loop?K:0)+i?-1:1);
  },true);
  addEventListener('resize',lay);setTimeout(lay,300);
  r._mbBuild=build;build();
  /* 2.5秒ごとに自動で右へ。マウスを乗せている間・指で触っている間・ポップアップを開いている間・画面に見えていない間は止める */
  var hover=false,last=Date.now();
  box.addEventListener('mouseenter',function(){hover=true});
  box.addEventListener('mouseleave',function(){hover=false;last=Date.now()});
  box.addEventListener('pointerdown',function(){last=Date.now()+3000});
  [p,x].forEach(function(b){b.addEventListener('click',function(){last=Date.now()})});
  var calm=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(!calm)setInterval(function(){
    var b=box.getBoundingClientRect(),seen=b.bottom>0&&b.top<innerHeight&&b.height>0;
    if(!loop||hover||!seen||sx!==null||document.hidden||document.querySelector('.sheet.open,.oc-pop:not([hidden]),.oc-spop:not([hidden])'))return;
    if(Date.now()-last<2500)return;
    last=Date.now();go(1);
  },250);
}
/* 季節の見どころ：画面の端まで見せ（本文の外は薄く）、矢印はひと月ぶん（カード1枚ぶん）ずつ */
function mcarWide(box,r,p,x){
  function lay(){
    var z=ocZoom(box),vw=document.documentElement.clientWidth/z,bl=box.getBoundingClientRect().left/z,bw=box.clientWidth,keep=r.scrollLeft;
    var pr=Math.max(0,vw-bl-bw);
    r.style.width=vw+'px';r.style.marginLeft=(-bl)+'px';r.style.paddingLeft=bl+'px';r.style.paddingRight=pr+'px';r.style.scrollPaddingLeft=bl+'px';
    r.style.setProperty('--fl',bl+'px');r.style.setProperty('--fr',pr+'px');
    r.scrollLeft=keep;
  }
  function col(){var a=r.querySelectorAll('.mlab');return a.length>1?a[1].offsetLeft-a[0].offsetLeft:240}
  /* いまの位置を月の列にそろえてから、ひと月ぶん動かす */
  function go(d){var c=col(),now=Math.round(r.scrollLeft/c);r.scrollTo({left:(now+d)*c,behavior:'smooth'})}
  p.onclick=function(){go(-1)};x.onclick=function(){go(1)};
  box.classList.add('wide');
  addEventListener('resize',lay);setTimeout(lay,300);lay();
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
    qa('a[href="../discover/"]').filter(function(a){return !a.closest('.oc-ways,.oc-hd,.oc-foot')}).slice(1).forEach(drop);/* フッターの「ディスカバー大洲」は残す */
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
      var key=(b.dataset.go||'').replace('ev-',''),first=document.getElementById('ev-'+key),evs=[],day=b.dataset.day;
      /* その日に開かれる行事（数日にまたがるものも）を全部出す */
      if(day)evs=[].filter.call(soon.querySelectorAll('.ev'),function(v){return v.dataset.s<=day&&day<=v.dataset.e});
      else if(first){evs.push(first);var nx=first.nextElementSibling,t=first.querySelector('.db');
        while(nx&&nx.classList.contains('ev')&&!nx.id){var u=nx.querySelector('.db');if(t&&u&&t.textContent===u.textContent){evs.push(nx);nx=nx.nextElementSibling}else break}}
      var p=key.split('-');pop.querySelector('h4').textContent=(+p[1])+'月'+(+p[2])+'日'+(day?'の行事':'に始まる行事');
      var body=pop.querySelector('.oc-body');body.innerHTML='';
      evs.forEach(function(v){var c=v.cloneNode(true);c.removeAttribute('id');body.appendChild(c)});
      pop.hidden=false;pop.querySelector('.oc-x').focus();
    },true);
  }
});
})();
