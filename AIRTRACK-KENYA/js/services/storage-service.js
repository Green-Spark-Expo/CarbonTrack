/* Browser storage wrapper. Preferences only: nothing here is secure or server-side. */
ATK.store={
 get(k,d){try{const v=localStorage.getItem('atk.'+k);return v?JSON.parse(v):d}catch(e){return d}},
 set(k,v){try{localStorage.setItem('atk.'+k,JSON.stringify(v));return true}catch(e){return false}}
};
