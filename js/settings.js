/* Preferences (browser storage only) and the Settings page. */
ATK.settings={
 get(){const s=ATK.store.get('settings',{});return{...ATK.C.DEFAULTS,...s,layers:{...ATK.C.DEFAULTS.layers,...(s.layers||{})}}},
 set(p){ATK.store.set('settings',{...this.get(),...p})}
};
ATK.pages.settings=async main=>{
 const S=ATK.settings.get(),F=ATK.fmt,ck=(id,v,l)=>`<label class="row-check"><input type="checkbox" id="${id}" ${v?'checked':''}> ${l}</label>`;
 main.innerHTML=`<div class="dash"><section class="card c6"><h2 class="card-h">Appearance and units</h2><div class="field"><label for="th">Theme</label><select class="input" id="th"><option value="light">Light</option><option value="dark">Dark</option></select></div>
  <div class="field"><label for="un">Temperature units</label><select class="input" id="un"><option value="metric">Celsius</option><option value="imperial">Fahrenheit</option></select></div>
  <h3>Dashboard</h3>${ck('sp',S.showPreview,'Show map preview on Overview')}${ck('sa',S.showActivity,'Show recent monitoring activity')}${ck('nt',S.notify,'Show in-app confirmation messages')}</section>
  <section class="card c6"><h2 class="card-h">Map layers shown by default</h2>${Object.entries(ATK.C.LAYER_NAMES).map(([k,n])=>ck('l_'+k,S.layers[k],n)).join('')}</section>
  <section class="card c6"><h2 class="card-h">Alert thresholds</h2><p class="muted">Reference: ${F.esc(ATK.C.REF)}</p><div class="form-grid" style="margin-top:12px"><div class="field"><label for="t25">PM2.5 (µg/m³)</label><input class="input" id="t25" type="number" min="1" step=".1" value="${S.pm25}"></div><div class="field"><label for="t10">PM10 (µg/m³)</label><input class="input" id="t10" type="number" min="1" step=".1" value="${S.pm10}"></div></div></section>
  <section class="card c6"><h2 class="card-h">API connection</h2><div class="field"><label for="ap">API base URL</label><input class="input" id="ap" placeholder="https://example.org/api" value="${F.esc(S.apiBase)}"></div><p class="muted" id="as">Status: ${S.apiBase?'URL set, not tested':'Not connected (demonstration mode)'}</p><button class="btn ghost sm" id="tp" type="button" style="margin-top:10px">Test connection</button></section></div>
  <div class="toolbar" style="margin-top:16px"><button class="btn" id="sv">Save settings</button><button class="btn ghost" id="rs">Reset to defaults</button><span class="muted">Stored in this browser only. No account or server is involved.</span></div>`;
 th.value=S.theme;un.value=S.units;
 sv.onclick=()=>{const a=+t25.value,b=+t10.value;if(!(a>0&&b>0))return ATK.toast('Enter thresholds greater than zero.',true);
  const layers={};Object.keys(ATK.C.LAYER_NAMES).forEach(k=>layers[k]=document.getElementById('l_'+k).checked);
  ATK.settings.set({units:un.value,showPreview:sp.checked,showActivity:sa.checked,notify:nt.checked,layers,pm25:a,pm10:b,apiBase:ap.value.trim()});ATK.shell.setTheme(th.value);ATK.shell.badge();ATK.toast('Settings saved')};
 rs.onclick=()=>{ATK.store.set('settings',{});ATK.shell.setTheme('light');ATK.toast('Defaults restored');ATK.pages.settings(main)};
 tp.onclick=async()=>{ATK.settings.set({apiBase:ap.value.trim()});as.textContent='Testing...';try{await ATK.api.ping();as.textContent='Status: connected'}catch(e){as.textContent='Status: '+e.message}}};
