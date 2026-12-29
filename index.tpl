<!doctype html><html lang="zh-Hans"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover,user-scalable=no"><title>竞速小钢炮 {{LABEL}}</title><meta name="theme-color" content="#0b171f"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><meta name="apple-mobile-web-app-title" content="竞速小钢炮"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; connect-src https://hot-hatch-sync.pages.dev https://hot-hatch-save.hot-hatch-racing.workers.dev; base-uri 'none'; form-action 'none'"><link rel="icon" href="data:,"><!--NOTICE--><style>
*{box-sizing:border-box}html,body{margin:0;width:100%;height:100%;overflow:hidden;background:#152237;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;overscroll-behavior:none;-webkit-tap-highlight-color:transparent}canvas{display:block;position:absolute;inset:0;width:100%;height:100%}#note{position:absolute;top:45%;width:100%;text-align:center;font:600 14px system-ui;color:white;background:#122032}
/*STYLES*/
</style></head><body><canvas id="road"></canvas><canvas id="hud"></canvas>
<div id="safe"></div><div id="whats-new" hidden></div><div id="desktop-update" hidden></div><div id="settings" hidden></div>
<button id="update-game" type="button" hidden>更新已就绪 · 点击重新打开</button>
<div id="cloud" hidden></div><div id="rankings" hidden></div><div id="paint-studio" hidden></div>
<div id="memorial" hidden></div>
<dialog id="edit-driver" aria-label="修改车手昵称"><button type="button" id="discard-name" aria-label="取消改名">×</button></dialog>
<div id="driver" hidden>
<form id="driverForm" autocomplete="off" novalidate>
<label for="nickname">车手昵称<span id="counter">0 / 12</span></label>
<input id="nickname" type="text" placeholder="车手" aria-describedby="tip" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="256" enterkeyhint="done">
<div id="tip" role="status" aria-live="polite"></div>
<button type="submit" id="continue">保存昵称</button>
</form></div>
<div id="note">正在准备赛道…</div><script>window.onerror=(msg,url,line,col)=>{const e=document.getElementById('note');e.style.display='block';e.textContent=msg+' · '+line+' / '+col}</script><script>/*FILE*/</script></body></html>
