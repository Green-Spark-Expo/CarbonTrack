/* Central data layer. Every page reads demonstration data here; swap load() for ATK.api calls later. */
ATK.data={
 _d:null,end:0,
 async load(){
  if(this._d)return this._d;
  const names=['sensors','readings','alerts','facilities','community-reports'];let out;
  try{out=await Promise.all(names.map(async n=>{const r=await fetch(ATK.root+'data/'+n+'.json');if(!r.ok)throw new Error(n);return r.json()}))}
  catch(e){/* file:// fallback: fetch is blocked, so use the bundled script copy */
   await new Promise((ok,no)=>{const s=document.createElement('script');s.src=ATK.root+'data/demo-data.js';s.onload=ok;s.onerror=()=>no(new Error('Demonstration data could not be loaded.'));document.head.appendChild(s)});
   out=names.map(n=>window.ATK_DEMO[n])}
  const[sensors,readings,alerts,facilities,reports]=out;
  readings.forEach(r=>r._t=Date.parse(r.timestamp));
  this._d={sensors,readings,alerts,facilities,reports};this.end=Math.max(...readings.map(r=>r._t));return this._d},
 sensors(){return this._d.sensors},
 sensor(id){return this._d.sensors.find(s=>s.sensor_id===id)},
 latest(id){let b=null;this._d.readings.forEach(r=>{if(r.sensor_id===id&&(!b||r._t>b._t))b=r});return b},
 latestAll(){return this.sensors().map(s=>({s,r:this.latest(s.sensor_id)}))},
 /* Readings for one station (or 'all' = network mean per timestamp) in the last h hours of the dataset. */
 series(id,h){const e=this.end-h*36e5;let rs=this._d.readings.filter(r=>r._t>=e&&(id==='all'||r.sensor_id===id));
  if(id==='all'){const g={};rs.forEach(r=>(g[r._t]=g[r._t]||[]).push(r));
   rs=Object.keys(g).map(t=>{const a=g[t],m=k=>a.reduce((s,x)=>s+x[k],0)/a.length;return{_t:+t,timestamp:a[0].timestamp,sensor_id:'all',pm25:m('pm25'),pm10:m('pm10'),temperature:m('temperature'),humidity:m('humidity')}})}
  return rs.sort((a,b)=>a._t-b._t)},
 kpis(){const on=this.latestAll().filter(x=>x.s.status==='online'&&x.r),m=k=>on.length?on.reduce((s,x)=>s+x.r[k],0)/on.length:null;
  return{pm25:m('pm25'),pm10:m('pm10'),temp:m('temperature'),rh:m('humidity'),online:on.length,total:this.sensors().length,alerts:ATK.alerts.open().length}},
 facilities(){return this._d.facilities},
 reports(){return[...ATK.store.get('reports',[]),...this._d.reports]},
 addReport(r){const l=ATK.store.get('reports',[]);l.unshift(r);ATK.store.set('reports',l)}
};
