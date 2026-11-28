/* ESP32 payload contract. Real devices POST to the backend, never to the browser. */
ATK.sensor={
 REQUIRED:['sensor_id','pm25','pm10','temperature','humidity','timestamp'],
 validate(p){const e=[];this.REQUIRED.forEach(k=>{if(p[k]==null)e.push('Missing '+k)});
  ['pm25','pm10'].forEach(k=>{if(p[k]<0||p[k]>1000)e.push(k+' is out of range')});
  if(p.humidity<0||p.humidity>100)e.push('humidity is out of range');
  if(isNaN(Date.parse(p.timestamp)))e.push('timestamp is not valid ISO 8601');return e},
 normalize:p=>({...p,data_source:'sensor'})
};
