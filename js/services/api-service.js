/* REST placeholders. Active only when an API base URL is set in Settings. No secrets live in frontend code. */
ATK.api={
 base(){return(ATK.settings.get().apiBase||'').replace(/\/$/,'')},
 configured(){return!!this.base()},
 async req(path,opt){if(!this.configured())throw new Error('API base URL is not set. The app is running in demonstration mode.');
  const r=await fetch(this.base()+path,{headers:{'Content-Type':'application/json'},...opt});if(!r.ok)throw new Error('API returned '+r.status);return r.json()},
 getReadings(id,hours){return this.req('/readings?sensor_id='+encodeURIComponent(id)+'&hours='+hours)},
 getStations(){return this.req('/stations')},
 postReading(p){const e=ATK.sensor.validate(p);return e.length?Promise.reject(new Error(e.join(', '))):this.req('/readings',{method:'POST',body:JSON.stringify(p)})},
 getAlerts(){return this.req('/alerts')},
 postReport(r){return this.req('/community-reports',{method:'POST',body:JSON.stringify(r)})},
 ping(){return this.req('/health')}
};
