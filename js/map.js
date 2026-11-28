/* Leaflet GIS module and the Live GIS Map page. */
ATK.map={
 create(id,o={}){const el=document.getElementById(id);
  if(typeof L==='undefined'){el.innerHTML='<div class="state err">Map could not load. Check your internet connection.</div>';return null}
  const S=ATK.settings.get(),D=ATK.data,F=ATK.fmt,on=k=>(!o.only||o.only.includes(k))&&S.layers[k]!==false;
  const map=L.map(id,{scrollWheelZoom:!o.preview}).setView(ATK.C.MAP_CENTER,ATK.C.MAP_ZOOM);
  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; OpenStreetMap contributors'}).addTo(map);
  const G={},idx=[],pin=(c,t)=>L.divIcon({className:'',html:`<div class="pin ${c}" title="${F.esc(t)}"></div>`,iconSize:[16,16]}),grp=k=>G[k]=G[k]||L.layerGroup();
  if(on('sensors'))D.latestAll().forEach(({s,r})=>{const lv=s.status==='offline'||!r?{k:'off'}:F.level(r.pm25);
   const m=L.marker([s.latitude,s.longitude],{icon:L.divIcon({className:'',html:`<div class="s-pin ${lv.k}">${r?F.num(r.pm25,0):'--'}</div>`,iconSize:[38,38]})}).bindPopup(`<b>${F.esc(s.sensor_name)}</b><br>${F.esc(s.location)}<br>Status: ${s.status}<br>${r?`PM2.5 ${F.num(r.pm25)} / PM10 ${F.num(r.pm10)} µg/m³<br>${F.temp(r.temperature)}, ${F.num(r.humidity,0)}% RH<br>${F.dt(r.timestamp)}`:'No data'}<br><i>Demonstration data</i>`);
   m.on('click',()=>o.onSelect&&o.onSelect(s,r));m.addTo(grp('sensors'));idx.push({n:s.sensor_name+' '+s.sensor_id,m,ll:[s.latitude,s.longitude]})});
  D.facilities().forEach(f=>{const k=f.facility_type;if(!on(k))return;let l;
   if(k==='road')l=L.polyline(f.path,{color:'#4A5650',weight:4,opacity:.8});else if(k==='hotspot')l=L.circle([f.latitude,f.longitude],{radius:350,color:'#C93C3C',weight:2,fillColor:'#C93C3C',fillOpacity:.18});else l=L.marker([f.latitude,f.longitude],{icon:pin(k,f.facility_name)});
   l.bindPopup(`<b>${F.esc(f.facility_name)}</b><br>${k} (illustrative)`).addTo(grp(k));if(f.latitude!=null)idx.push({n:f.facility_name,m:l,ll:[f.latitude,f.longitude]})});
  if(on('reports'))D.reports().forEach(r=>L.marker([r.latitude,r.longitude],{icon:pin('reports',r.category)}).bindPopup(`<b>${F.esc(r.category)}</b><br>${F.esc(r.description)}<br><i>${F.esc(r.status)}: not a verified incident</i>`).addTo(grp('reports')));
  Object.entries(G).forEach(([k,g])=>g.addTo(map));
  if(!o.preview){L.control.layers(null,Object.fromEntries(Object.entries(G).map(([k,g])=>[ATK.C.LAYER_NAMES[k],g])),{collapsed:true}).addTo(map);
   const lg=L.control({position:'bottomleft'});lg.onAdd=()=>{const d=L.DomUtil.create('div','legend');d.innerHTML='<i style="background:#2F9A0F;border-radius:50%"></i>Low <i style="background:#C98A00;border-radius:50%"></i>Moderate <i style="background:#C93C3C;border-radius:50%"></i>High <i style="background:#7B8A80;border-radius:50%"></i>Offline<br>Circle value is PM2.5 µg/m³ vs your threshold';return d};lg.addTo(map)}
  setTimeout(()=>map.invalidateSize(),200);
  return{map,remove:()=>map.remove(),fly(ll){map.flyTo(ll,16)},
   find(q){q=q.toLowerCase();const h=idx.find(i=>i.n.toLowerCase().includes(q));if(!h)return false;map.flyTo(h.ll,16);h.m.openPopup&&h.m.openPopup();return true}}},
};
ATK.pages['live-map']=async main=>{
 const F=ATK.fmt,p=new URLSearchParams(location.search);
 main.innerHTML=`<div class="toolbar"><form id="sf" class="toolbar" style="margin:0;flex:1"><input class="input" id="sq" placeholder="Search a station or place" aria-label="Search locations"><button class="btn" type="submit">Find</button></form></div>
  <div class="map-wrap"><div id="bigmap" class="map lg"></div><aside class="card" id="info"><h2 class="card-h">Station details</h2><p class="muted">Select a station marker to see its latest reading. Layers can be toggled with the control on the map. All locations are illustrative.</p></aside></div>`;
 const m=ATK.map.create('bigmap',{onSelect:(s,r)=>{const l=F.level(r&&r.pm25);document.getElementById('info').innerHTML=`<h2 class="card-h">${F.esc(s.sensor_name)}</h2>${F.badge(s.status,s.status)} ${F.badge(l.l+' PM2.5',l.k)}<dl class="dl"><dt>Station</dt><dd>${s.sensor_id}</dd><dt>Location</dt><dd>${F.esc(s.location)}</dd><dt>PM2.5</dt><dd>${r?F.num(r.pm25)+' µg/m³':'--'}</dd><dt>PM10</dt><dd>${r?F.num(r.pm10)+' µg/m³':'--'}</dd><dt>Temp</dt><dd>${r?F.temp(r.temperature):'--'}</dd><dt>Humidity</dt><dd>${r?F.num(r.humidity,0)+'%':'--'}</dd><dt>Time</dt><dd>${r?F.dt(r.timestamp):'--'}</dd></dl><a class="btn ghost sm" href="air-quality.html?sensor=${s.sensor_id}">View trends</a><div class="note">Demonstration data, not an official assessment.</div>`}});
 if(!m)return;document.getElementById('sf').onsubmit=e=>{e.preventDefault();const q=document.getElementById('sq').value.trim();if(q&&!m.find(q))ATK.toast('No station or place matches "'+q+'".',true)};
 if(p.get('sensor'))m.find(p.get('sensor'))};
