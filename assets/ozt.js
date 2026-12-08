/* LINEから来た人の合言葉（?ozt=）を受け取り、フォームのボタンを中継（LINEの裏側）経由にする。
   ・?ozt= は sessionStorage に保存し、アドレスバーからはすぐ消す（URLを人に送っても渡らない・解析に残らない）
   ・合言葉があるときだけ、仕事の相談ボタンを中継 /f/shigoto?t=… に差し替える。ないときは今のフォームのまま
   ・中継は本番が基本。STGのLINEから開いたときだけ ?ozenv=stg が付くので、そのときはSTGの中継を使う
     （本番もSTGも同じ pages.dev を開くので、ホスト名では見分けない） */
(function(){
  var KEY='ozt',ENV='ozenv';
  var RELAY={
    prod:'https://ozu555-line.kita-management.workers.dev/f/',
    stg:'https://ozu555-line-staging.kita-management.workers.dev/f/'
  };
  /* 今のフォームURL（? と # より前）→ 中継の名前 */
  var FORMS={
    'https://forms.gle/doNvuMsXBFiUQsbc7':'shigoto', /* 仕事の相談 */
    'https://docs.google.com/forms/d/e/1FAIpQLSdtpcD2AVIDRpnaTf-ipNMQFQNbYWm8xONBHPD3l1qbrl_pMA/viewform':'otoiawase' /* お問い合わせ */
  };
  var tok=null,env=null;
  try{
    var u=new URL(location.href),p=u.searchParams,v=p.get(KEY),e=p.get(ENV);
    if(v!==null){
      if(/^[0-9a-f]{32}$/.test(v)){
        sessionStorage.setItem(KEY,v);
        if(e==='stg')sessionStorage.setItem(ENV,'stg');else sessionStorage.removeItem(ENV);
      }
    }else if(e==='stg'){sessionStorage.setItem(ENV,'stg')}
    if(v!==null||e!==null){
      p.delete(KEY);p.delete(ENV);
      history.replaceState(history.state,'',u.pathname+(p.toString()?'?'+p.toString():'')+u.hash);
    }
    tok=sessionStorage.getItem(KEY);
    env=sessionStorage.getItem(ENV);
  }catch(x){}
  if(!tok||!/^[0-9a-f]{32}$/.test(tok))return;
  var base=env==='stg'?RELAY.stg:RELAY.prod;
  function fix(a){
    var name=FORMS[(a.getAttribute('href')||'').split(/[?#]/)[0]];
    if(name)a.setAttribute('href',base+name+'?t='+tok);
  }
  function wire(){[].forEach.call(document.querySelectorAll('a[href]'),fix)}
  /* あとからJSで足されるリンク（上のメニューの「お問い合わせ」など）にも効くよう、押した瞬間にも差し替える */
  document.addEventListener('click',function(ev){var a=ev.target.closest&&ev.target.closest('a[href]');if(a)fix(a)},true);
  document.readyState!=='loading'?wire():document.addEventListener('DOMContentLoaded',wire);
  window.addEventListener('load',wire);
})();
