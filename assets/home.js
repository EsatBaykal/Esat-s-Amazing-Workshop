/* Her aracın sol altına "Atölyeye dön" butonu ekler. */
(function () {
  if (window.top !== window.self) return; // iframe içinde gösterme
  var css = '#ew-home{position:fixed;left:14px;bottom:14px;z-index:25;display:flex;align-items:center;gap:8px;height:40px;padding:0 14px 0 10px;border-radius:20px;background:#0a0e15;color:#eaf0f8;font:600 14px/1 "Atkinson Hyperlegible",system-ui,sans-serif;text-decoration:none;box-shadow:0 4px 14px rgba(0,0,0,.25);border:1px solid rgba(255,255,255,.18);opacity:.92;transition:opacity .15s}'
    + '#ew-home:hover{opacity:1}#ew-home:focus-visible{outline:3px solid var(--mark,#ff5a1f);outline-offset:2px}'
    + '#ew-home svg{width:18px;height:18px;flex:none}'
    + '@media(max-width:600px){#ew-home{height:44px;width:44px;padding:0;justify-content:center}#ew-home span{display:none}}'
    + '@media print{#ew-home{display:none}}';
  function add() {
    if (document.getElementById('ew-home')) return;
    var s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    var a = document.createElement('a');
    a.id = 'ew-home';
    a.href = '../../';
    var en=false;try{en=localStorage.getItem('ew-lang')==='en'}catch(e){}
    var lab=window.ewTr?window.ewTr('Tüm araçlar','All tools'):en?'All tools':'Tüm araçlar';
    a.title = lab;
    a.setAttribute('aria-label', lab);
    a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5h4v5"/></svg><span>' + lab + '</span>';
    document.body.appendChild(a);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
})();
