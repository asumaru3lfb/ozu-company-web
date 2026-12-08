/* LINEから来た人の合言葉（?ozt=）を受け取り、フォームのボタンを中継（LINEの裏側）経由にする。
   ・?ozt= は sessionStorage に保存し、アドレスバーからはすぐ消す（URLを人に送っても渡らない・解析に残らない）
   ・合言葉があるときだけ、仕事の相談ボタンを中継 /f/shigoto?t=… に差し替える。ないときは今のフォームのまま
   ・本番（ozu-company.com）は本番の中継、それ以外（pages.dev・github.io など）はSTGの中継を使う */
(function(){
  var KEY='ozt';
  var RELAY=/(^|\.)ozu-company\.com$/.test(location.hostname)
    ?'https://ozu555-line.kita-management.workers.dev/f/'
    :'https://ozu555-line-staging.kita-management.workers.dev/f/';
  /* 今のフォームURL → 中継の名前 */
  var FORMS={
    'https://forms.gle/doNvuMsXBFiUQsbc7':'shigoto' /* 仕事の相談 */
  };
  var tok=null;
  try{
    var u=new URL(location.href),v=u.searchParams.get(KEY);
    if(v!==null){
      if(/^[0-9a-f]{32}$/.test(v))sessionStorage.setItem(KEY,v);
      u.searchParams.delete(KEY);
      history.replaceState(history.state,'',u.pathname+(u.searchParams.toString()?'?'+u.searchParams.toString():'')+u.hash);
    }
    tok=sessionStorage.getItem(KEY);
  }catch(e){}
  if(!tok||!/^[0-9a-f]{32}$/.test(tok))return;
  function wire(){
    [].forEach.call(document.querySelectorAll('a[href]'),function(a){
      var name=FORMS[a.getAttribute('href').split('#')[0]];
      if(name)a.setAttribute('href',RELAY+name+'?t='+tok);
    });
  }
  document.readyState!=='loading'?wire():document.addEventListener('DOMContentLoaded',wire);
})();
