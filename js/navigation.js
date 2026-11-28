/* Shared shell: sidebar, top bar, notification panel, toasts, modal, theme. */
ATK.icon=(n,s=20)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ATK.C.ICONS[n]||''}</svg>`;
ATK.toast=(m,err)=>{if(!err&&ATK.settings.get().notify===false)return;const t=document.createElement('div');t.className='toast'+(err?' err':'');t.textContent=m;document.getElementById('toasts').appendChild(t);setTimeout(()=>t.remove(),3200)};
ATK.modal={open(h){document.getElementById('modalBody').innerHTML=h;document.getElementById('modal').hidden=false},close(){document.getElementById('modal').hidden=true}};
ATK.shell={
 setTheme(n){ATK.settings.set({theme:n});document.documentElement.dataset.theme=n;this.paintTheme();window.dispatchEvent(new Event('atk:theme'))},
 paintTheme(){const d=document.documentElement.dataset.theme==='dark',b=document.getElementById('themeBtn');b.innerHTML=ATK.icon(d?'sun':'moon');b.title='Switch to '+(d?'light':'dark')+' mode'},
 render(page){
  const r=ATK.root,P=ATK.C.PAGES,cur=P.find(p=>p[0]===page)||P[0];
  document.getElementById('shell').innerHTML=`<a class="skip" href="#main">Skip to content</a>
  <aside class="sidebar" id="sidebar" aria-label="Main navigation"><a class="brand" href="${r}index.html"><img src="${r}assets/images/logo-icon.svg" alt="" width="34" height="34"><span><b>AirTrack</b> Kenya</span></a>
   <nav>${P.map(p=>`<a href="${r}pages/${p[0]}.html" class="${p[0]===page?'active':''}"${p[0]===page?' aria-current="page"':''}>${ATK.icon(p[2])}<span>${p[1]}</span><em class="nav-badge" data-badge="${p[0]}" hidden></em></a>`).join('')}</nav>
   <div class="side-foot">A Carbon Track project<br>Local air. Local data. Local action.</div></aside><div class="scrim" id="scrim"></div>
  <div class="content"><header class="topbar"><button class="icon-btn menu-btn" id="menuBtn" aria-label="Open navigation">${ATK.icon('menu')}</button>
   <div class="titles"><nav class="crumbs" aria-label="Breadcrumb">AirTrack Kenya / <span>${cur[1]}</span></nav><h1>${cur[1]}</h1></div>
   <form class="search" id="searchForm" role="search">${ATK.icon('search',16)}<input id="q" type="search" placeholder="Search stations" aria-label="Search stations"></form>
   <span class="demo-pill" title="All values are bundled demonstration data">Demonstration data</span><time class="clock" id="clock"></time>
   <button class="icon-btn" id="bellBtn" aria-label="Notifications" aria-expanded="false">${ATK.icon('bell')}<i class="dot" id="bellDot" hidden></i></button>
   <button class="icon-btn" id="themeBtn" aria-label="Toggle light or dark theme"></button><div class="avatar" title="Profile placeholder. The prototype has no sign-in.">GG</div></header>
   <div class="notif" id="notif" hidden></div><main id="main" tabindex="-1"></main>
   <footer class="foot">AirTrack Kenya prototype by Green Guard. Values shown are demonstration data and sensor readings, not official air quality assessments.</footer></div>
  <div class="toasts" id="toasts" aria-live="polite"></div>
  <div class="modal" id="modal" hidden><div class="modal-card" role="dialog" aria-modal="true"><button class="icon-btn modal-x" id="modalX" aria-label="Close">&times;</button><div id="modalBody"></div></div></div>`;
  const $=id=>document.getElementById(id);this.paintTheme();
  $('themeBtn').onclick=()=>{const n=document.documentElement.dataset.theme==='dark'?'light':'dark';this.setTheme(n);ATK.toast('Switched to '+n+' mode')};
  $('menuBtn').onclick=()=>document.body.classList.add('nav-open');$('scrim').onclick=()=>document.body.classList.remove('nav-open');
  $('modalX').onclick=ATK.modal.close;$('modal').onclick=e=>{if(e.target.id==='modal')ATK.modal.close()};
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){ATK.modal.close();$('notif').hidden=true}});
  $('searchForm').onsubmit=e=>{e.preventDefault();location.href=r+'pages/sensors.html?q='+encodeURIComponent($('q').value)};
  $('bellBtn').onclick=()=>{const n=$('notif');n.hidden=!n.hidden;$('bellBtn').setAttribute('aria-expanded',!n.hidden)};
  const tick=()=>$('clock').textContent=new Date().toLocaleString('en-KE',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});tick();setInterval(tick,30000)},
 /* Refresh badges and the notification list from open alerts. */
 badge(){const o=ATK.alerts.open(),F=ATK.fmt;
  document.getElementById('bellDot').hidden=!o.length;const nb=document.querySelector('[data-badge=alerts]');nb.hidden=!o.length;nb.textContent=o.length;
  document.getElementById('notif').innerHTML='<strong>Open alerts</strong>'+(o.length?o.slice(0,5).map(a=>`<a href="${ATK.root}pages/alerts.html"><b>${F.esc(a.alert_type)}</b><br><span class="muted">${F.esc(a.sensor_id)} · ${F.dt(a.timestamp)}</span></a>`).join(''):'<p class="muted">No open alerts.</p>')}
};
