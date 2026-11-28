/* Display helpers shared by all pages. */
ATK.fmt={
 esc:s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),
 num:(v,d=1)=>v==null||isNaN(v)?'--':Number(v).toFixed(d),
 temp(v){return ATK.settings.get().units==='imperial'?(v*9/5+32).toFixed(1)+' °F':Number(v).toFixed(1)+' °C'},
 dt:s=>new Date(s).toLocaleString('en-KE',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}),
 tl(t,h){const d=new Date(t);return h<=24?d.toLocaleTimeString('en-KE',{hour:'2-digit',minute:'2-digit'}):d.toLocaleDateString('en-KE',{day:'numeric',month:'short'})+(h<=168?' '+d.getHours()+':00':'')},
 /* Screening level relative to the user's configured threshold (not an official index). */
 level(v,key='pm25'){const t=ATK.settings.get()[key];if(v==null)return{k:'off',l:'No data'};return v<=t*.4?{k:'ok',l:'Low'}:v<=t?{k:'mod',l:'Moderate'}:v<=t*2?{k:'high',l:'High'}:{k:'vhigh',l:'Very high'}},
 badge:(t,k)=>`<span class="badge ${k||''}">${ATK.fmt.esc(t)}</span>`,
 empty:m=>`<div class="state"><strong>${m}</strong></div>`
};
