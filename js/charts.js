/* Chart.js wrapper (re-themes on light/dark change) and the Air Quality page. */
ATK.charts={_a:{},_c:{},
 css:v=>getComputedStyle(document.documentElement).getPropertyValue(v).trim(),
 draw(id,labels,sets,o={}){const c=document.getElementById(id);if(!c)return;this._a[id]=[id,labels,sets,o];
  if(typeof Chart==='undefined'){c.parentNode.innerHTML='<div class="state err">Charts could not load. Check your internet connection.</div>';return}
  if(this._c[id])this._c[id].destroy();const tx=this.css('--muted'),gr=this.css('--line');Chart.defaults.font.family="Inter,system-ui,sans-serif";
  this._c[id]=new Chart(c,{type:o.type||'line',data:{labels,datasets:sets.map(s=>({label:s.label,data:s.data,borderColor:this.css(s.color),backgroundColor:this.css(s.color),borderWidth:2,pointRadius:0,tension:.3,borderDash:s.dash||[]}))},
   options:{responsive:true,maintainAspectRatio:false,interaction:{mode:'index',intersect:false},plugins:{legend:{display:sets.length>1,labels:{color:tx,boxWidth:12}}},
    scales:{x:{ticks:{color:tx,maxTicksLimit:8},grid:{display:false}},y:{beginAtZero:true,ticks:{color:tx},grid:{color:gr},title:{display:!!o.unit,text:o.unit,color:tx}}}}})}
};
window.addEventListener('atk:theme',()=>Object.values(ATK.charts._a).forEach(a=>ATK.charts.draw(...a)));
ATK.pages['air-quality']=async main=>{
 const D=ATK.data,F=ATK.fmt,p=new URLSearchParams(location.search);let id=p.get('sensor')||'all',h=24;
 main.innerHTML=`<div class="toolbar"><select class="input" id="st" aria-label="Station"><option value="all">Network mean (all stations)</option>${D.sensors().map(s=>`<option value="${s.sensor_id}">${F.esc(s.sensor_id+' - '+s.sensor_name)}</option>`).join('')}</select>
  <div class="seg" id="rg">${Object.entries(ATK.C.RANGES).map(([k,v])=>`<button data-h="${v}" class="${v===24?'on':''}">${k}</button>`).join('')}</div></div><div id="out"></div>
  <section class="card" style="margin-top:16px"><h2 class="card-h">About particulate matter</h2><p>PM2.5 and PM10 are airborne particles smaller than 2.5 and 10 micrometres. They come from vehicles, burning, dust and industry, and can reach deep into the lungs, which is why communities and health planners track them.</p>
  <div class="note">Readings here come from low-cost sensors (demonstration values in this prototype). They indicate local patterns and are not an official air quality assessment or regulatory measurement.</div></section>`;
 const st=document.getElementById('st');st.value=id;
 const draw=()=>{const rs=D.series(id,h),o=document.getElementById('out');
  if(!rs.length){o.innerHTML=F.empty('No readings in this period for this station. It may be offline or in maintenance.');return}
  o.innerHTML=`<div class="dash"><section class="card c6"><h2 class="card-h">PM2.5</h2><div class="chart sm"><canvas id="c1"></canvas></div></section><section class="card c6"><h2 class="card-h">PM10</h2><div class="chart sm"><canvas id="c2"></canvas></div></section>
  <section class="card c6"><h2 class="card-h">Temperature</h2><div class="chart sm"><canvas id="c3"></canvas></div></section><section class="card c6"><h2 class="card-h">Relative humidity</h2><div class="chart sm"><canvas id="c4"></canvas></div></section>
  <section class="card c12"><h2 class="card-h">Latest measurements</h2><div class="table-wrap"><table class="table"><thead><tr><th>Timestamp</th><th>PM2.5</th><th>PM10</th><th>Temp</th><th>Humidity</th></tr></thead><tbody>${rs.slice(-8).reverse().map(r=>`<tr><td>${F.dt(r.timestamp)}</td><td>${F.num(r.pm25)}</td><td>${F.num(r.pm10)}</td><td>${F.temp(r.temperature)}</td><td>${F.num(r.humidity,0)}%</td></tr>`).join('')}</tbody></table></div></section></div>`;
  const L=rs.map(r=>F.tl(r._t,h)),cv=(i,l,k,c,u)=>ATK.charts.draw(i,L,[{label:l,data:rs.map(r=>k==='temperature'&&ATK.settings.get().units==='imperial'?r[k]*9/5+32:+r[k].toFixed(1)),color:c}],{unit:u});
  cv('c1','PM2.5 (µg/m³)','pm25','--primary','µg/m³');cv('c2','PM10 (µg/m³)','pm10','--leaf','µg/m³');cv('c3','Temperature','temperature','--warn',ATK.settings.get().units==='imperial'?'°F':'°C');cv('c4','Humidity','humidity','--muted','%')};
 st.onchange=()=>{id=st.value;draw()};
 document.getElementById('rg').onclick=e=>{const b=e.target.closest('button');if(!b)return;h=+b.dataset.h;document.querySelectorAll('#rg button').forEach(x=>x.classList.toggle('on',x===b));draw()};draw()};
