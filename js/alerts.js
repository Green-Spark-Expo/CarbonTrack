/* Threshold evaluation, review state and the Alerts page. */
ATK.alerts={
 /* Build alerts from the latest reading of each online station against the configured thresholds. */
 derive(){const t=ATK.settings.get(),out=[];ATK.data.latestAll().forEach(({s,r})=>{if(!r||s.status!=='online')return;
  [['pm25','Elevated PM2.5'],['pm10','Elevated PM10']].forEach(([k,n])=>{if(r[k]>t[k])out.push({alert_id:'AUTO-'+s.sensor_id+'-'+k,sensor_id:s.sensor_id,alert_type:n,severity:r[k]>2*t[k]?'high':'medium',description:`Latest reading ${r[k]} µg/m³ is above your configured threshold of ${t[k]} µg/m³.`,timestamp:r.timestamp,status:'open'})})});return out},
 all(){const rev=new Set(ATK.store.get('reviewed',[])),l=[...ATK.data._d.alerts.map(a=>({...a})),...this.derive()];l.forEach(a=>{if(rev.has(a.alert_id))a.status='reviewed'});return l.sort((a,b)=>b.timestamp.localeCompare(a.timestamp))},
 open(){return this.all().filter(a=>a.status==='open')},
 review(id){const r=ATK.store.get('reviewed',[]);if(!r.includes(id))r.push(id);ATK.store.set('reviewed',r)}
};
ATK.pages.alerts=async main=>{
 const F=ATK.fmt,S=ATK.settings.get(),types=[...new Set(ATK.alerts.all().map(a=>a.alert_type))];
 main.innerHTML=`<section class="card"><h2 class="card-h">Screening thresholds</h2><p>PM2.5 <b>${S.pm25}</b> µg/m³ and PM10 <b>${S.pm10}</b> µg/m³. <a href="settings.html">Change in Settings</a></p><p class="muted">${F.esc(ATK.C.REF)}</p></section>
 <section class="card" style="margin-top:16px"><div class="toolbar"><select class="input" id="fs"><option value="">All priorities</option><option>high</option><option>medium</option><option>low</option></select><select class="input" id="fa"><option value="">All statuses</option><option>open</option><option>reviewed</option></select><select class="input" id="ft"><option value="">All categories</option>${types.map(t=>`<option>${F.esc(t)}</option>`).join('')}</select><span class="muted" id="n"></span></div>
 <div class="table-wrap"><table class="table"><thead><tr><th>Priority</th><th>Category</th><th>Station</th><th>Description</th><th>Time</th><th>Status</th><th></th></tr></thead><tbody id="tb"></tbody></table></div></section>`;
 const draw=()=>{const l=ATK.alerts.all().filter(a=>(!fs.value||a.severity===fs.value)&&(!fa.value||a.status===fa.value)&&(!ft.value||a.alert_type===ft.value));n.textContent=l.length+' alerts';
  tb.innerHTML=l.length?l.map(a=>{const s=ATK.data.sensor(a.sensor_id);return`<tr><td>${F.badge(a.severity,a.severity)}</td><td>${F.esc(a.alert_type)}</td><td>${a.sensor_id}<br><span class="muted">${F.esc(s?s.location:'')}</span></td><td>${F.esc(a.description)}</td><td>${F.dt(a.timestamp)}</td><td>${F.badge(a.status,a.status==='open'?'mod':'reviewed')}</td><td>${a.status==='open'?`<button class="btn sm" data-id="${a.alert_id}">Mark reviewed</button>`:''}</td></tr>`}).join(''):`<tr><td colspan="7">${F.empty('No alerts match these filters.')}</td></tr>`};
 [fs,fa,ft].forEach(x=>x.onchange=draw);tb.onclick=e=>{const b=e.target.closest('button[data-id]');if(!b)return;ATK.alerts.review(b.dataset.id);ATK.shell.badge();draw();ATK.toast('Alert marked as reviewed')};draw()};
