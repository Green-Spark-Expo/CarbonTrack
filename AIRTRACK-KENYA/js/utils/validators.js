/* Form and payload validation. */
ATK.val={
 coords(lat,lng){lat=+lat;lng=+lng;return isFinite(lat)&&isFinite(lng)&&lat>=-5&&lat<=5.5&&lng>=33.5&&lng<=42},
 report(f){const e={};
  if(!f.category)e.category='Choose an incident category.';
  if((f.description||'').trim().length<10)e.description='Describe what you saw, in at least 10 characters.';
  if(!(f.location||'').trim())e.location='Enter a place name or landmark.';
  if(!ATK.val.coords(f.lat,f.lng))e.lat='Enter coordinates inside Kenya (latitude -5 to 5.5, longitude 33.5 to 42).';
  if(!f.time)e.time='Choose the date and time.';else if(Date.parse(f.time)>Date.now()+6e4)e.time='The time cannot be in the future.';
  if(f.photo&&f.photo.size>3e6)e.photo='Choose a photo under 3 MB.';return e}
};
