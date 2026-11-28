/* Boot: render the shell, load data, run the page module. */
(async function(){
 const page=document.body.dataset.page;ATK.shell.render(page);const main=document.getElementById('main');
 main.innerHTML='<div class="state"><span class="spinner"></span>Loading demonstration data</div>';
 try{await ATK.data.load();ATK.shell.badge();await ATK.pages[page](main)}
 catch(e){console.error(e);main.innerHTML=`<div class="state err"><strong>This page could not load.</strong><p>${ATK.fmt.esc(e.message||e)}</p><button class="btn" onclick="location.reload()">Reload</button></div>`}
})();
