{
const $=i=>document.getElementById(i),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ls={g:k=>{try{return localStorage.getItem('ms-'+k)}catch{return null}},s:(k,v)=>{try{v===null?localStorage.removeItem('ms-'+k):localStorage.setItem('ms-'+k,v);return true}catch{return false}}};
const eur=n=>n.toFixed(2).replace('.',',')+' $',mmss=s=>isFinite(s)?Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0'):'';
/* stockage des chansons sur le téléphone */
const db=new Promise((ok,ko)=>{const r=indexedDB.open('mon-studio',1);r.onupgradeneeded=()=>r.result.createObjectStore('c',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error)});
const tx=async(m,f)=>{const d=await db;return new Promise((ok,ko)=>{const t=d.transaction('c',m),q=f(t.objectStore('c'));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>ko(t.error)})};
const put=c=>tx('readwrite',s=>s.put(c)),del=id=>tx('readwrite',s=>s.delete(id));
let songs=[],jobs=[],mode='simple',ref=null,fav=false,cur=null,url=null,lock=null;
let tt;const toast=m=>{$('toast').textContent=m;$('toast').hidden=false;clearTimeout(tt);tt=setTimeout(()=>$('toast').hidden=true,5000)};
/* pochette dessinée à partir du numéro de la chanson */
function cov(id){let h=0;for(const c of id)h=(h*31+c.charCodeAt(0))>>>0;const P=['#f0573a','#ffd23c','#5cc3d6','#ff86bd','#fff6e6','#4fb286','#93b8ff'],a=P[h%7],b=P[(h%7+1+(h>>4)%5)%7],r=(h>>8)%360,k=(h>>12)%3;
  return `<svg viewBox="0 0 60 60" aria-hidden="true"><rect width="60" height="60" fill="${a}"/><g transform="rotate(${r} 30 30)" fill="${b}">${k===0?'<rect x="-15" y="30" width="90" height="60"/><circle cx="30" cy="30" r="13" fill="#15100d"/>':k===1?'<circle cx="18" cy="30" r="24"/><rect x="34" y="-20" width="9" height="100" fill="#15100d"/>':'<path d="M-10 60 30 0l40 60z"/><circle cx="30" cy="38" r="8" fill="#15100d"/>'}</g></svg>`}
function vue(v){for(const x of['creer','biblio','regl'])$('v-'+x).hidden=x!==v;for(const b of document.querySelectorAll('[data-v]'))b.classList.toggle('on',b.dataset.v===v);if(v==='biblio')liste();if(v==='regl')regl();scrollTo(0,0)}
function regl(){$('cle-e').textContent=ls.g('cle')?'Une clé est enregistrée.':'Aucune clé enregistrée.';$('dep').textContent=eur(+(ls.g(mois())||0))}
const mois=()=>{const d=new Date;return'dep-'+d.getFullYear()+'-'+(d.getMonth()+1)};
const modele=()=>$('duree').value==='0'?'lyria-3-clip-preview':'lyria-4';
function cout(){const p=PRIX[modele()]*$('nb').value;$('go').textContent=`Créer pour ${eur(p)}`;$('cout').textContent='Prix Google. Garde l’appli ouverte jusqu’à la fin.'}
function liste(){
  const q=$('cherche').value.toLowerCase(),l=songs.filter(s=>(!fav||s.fav)&&(s.titre+' '+s.style).toLowerCase().includes(q));
  $('liste').innerHTML=jobs.map(j=>`<div class="song"><span class="cov">${cov(j.id)}</span><div class="t"><b>${esc(j.titre)}</b><span class="${j.err?'err':'dim'}" style="white-space:normal">${j.err?esc(j.err):'En création, '+Math.round((Date.now()-j.t)/1000)+' s'}</span></div>${j.err?`<button data-jx="${j.id}" aria-label="Enlever">✕</button>`:''}</div>`).join('')+
  l.map(s=>`<div class="song${cur?.id===s.id?' now':''}"><button class="cov" data-play="${s.id}" aria-label="Lire ${esc(s.titre)}">${cov(s.id)}</button><button class="t" data-play="${s.id}"><b>${s.fav?'★ ':''}${esc(s.titre)}</b><span class="dim">${mmss(s.dur)} ${esc(s.style)}</span></button><button data-open="${s.id}" aria-label="Options de ${esc(s.titre)}">•••</button></div>`).join('')||(jobs.length?'':'<p class="dim">'+(songs.length?'Rien ne correspond.':'Aucune chanson pour le moment.')+'</p>');
}
setInterval(()=>{if(jobs.some(j=>!j.err)&&!$('v-biblio').hidden)liste()},1000);
const duree=b=>new Promise(ok=>{const a=new Audio,u=URL.createObjectURL(b),f=()=>{URL.revokeObjectURL(u);ok(a.duration||0)};a.preload='metadata';a.onloadedmetadata=f;a.onerror=f;setTimeout(f,4000);a.src=u});
async function veille(){try{const on=jobs.some(j=>!j.err);if(on&&!lock&&navigator.wakeLock)lock=await navigator.wakeLock.request('screen');if(!on&&lock){lock.release();lock=null}}catch{lock=null}}
async function lance(info,mod,contents){
  const j={id:crypto.randomUUID(),t:Date.now(),titre:info.titre};jobs.unshift(j);liste();veille();
  try{
    const r=await lyria(ls.g('cle'),mod,contents),blob=await b64blob(r.data,r.mime);
    ls.s(mois(),String(+(ls.g(mois())||0)+PRIX[mod]));
    const s={...info,id:j.id,cree:Date.now(),blob,mime:r.mime,sig:r.sig,texte:r.texte,modele:mod,fav:false,dur:await duree(blob)};
    songs.unshift(s);jobs=jobs.filter(x=>x!==j);
    try{await put(s)}catch{toast('Mémoire du téléphone pleine : télécharge vite « '+s.titre+' »')}
    toast('« '+s.titre+' » est prête');
  }catch(e){j.err=e instanceof Err?e.message:'Problème inattendu : '+e.message}
  veille();liste();
}
const court=t=>{t=t.trim().split('\n')[0];return t.length>42?t.slice(0,40)+'…':t};
$('go').onclick=()=>{
  if(!ls.g('cle')){vue('regl');toast('Mets d’abord ta clé Google');return}
  const f={mode,desc:$('desc').value,style:$('style').value,exclure:$('exclure').value,paroles:$('paroles').value,voix:$('voix').value,langue:$('langue').value,instru:$('instru').checked,duree:+$('duree').value,ref:mode==='avance'?ref:null};
  if(mode==='simple'?!f.desc.trim():!(f.style.trim()||f.paroles.trim())){toast(mode==='simple'?'Décris ta chanson':'Remplis le style ou les paroles');return}
  const mod=modele();if(f.ref&&mod!=='lyria-4'){toast('L’audio de départ demande 1 minute ou plus');return}
  const t=consigne(f),parts=[{text:t}];if(f.ref)parts.push({inlineData:{mimeType:f.ref.mime,data:f.ref.data}});
  const titre=(mode==='avance'&&$('titre').value.trim())||court(mode==='simple'?f.desc:f.style||f.paroles),n=+$('nb').value;
  for(let i=0;i<n;i++)lance({titre:titre+(n>1?' '+(i+1):''),style:court(mode==='simple'?f.desc:f.style),consigne:t},mod,[{role:'user',parts}]);
  vue('biblio');
};
/* lecteur */
const au=$('au');
function joue(id){const s=songs.find(x=>x.id===id);if(!s)return;if(cur?.id===id){au.paused?au.play():au.pause();return}
  cur=s;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(s.blob);au.src=url;au.play().catch(()=>{});$('pl').hidden=false;$('pt').textContent=s.titre;
  if('mediaSession'in navigator){navigator.mediaSession.metadata=new MediaMetadata({title:s.titre,artist:'Mon studio'})}liste()}
$('pp').onclick=()=>au.paused?au.play():au.pause();au.onplay=()=>$('pp').textContent='Pause';au.onpause=()=>$('pp').textContent='Lire';
au.ontimeupdate=()=>{if(au.duration){$('seek').value=au.currentTime/au.duration*1000;$('pc').textContent=mmss(au.currentTime)+' / '+mmss(au.duration)}};
$('seek').oninput=e=>{if(au.duration)au.currentTime=e.target.value/1000*au.duration};
au.onended=()=>{const i=songs.findIndex(s=>s.id===cur?.id);if(songs[i+1])joue(songs[i+1].id)};
/* fiche d'une chanson */
function fiche(id){const s=songs.find(x=>x.id===id),D=$('dlg');if(!s)return;
  D.innerHTML=`<label for="d-t" style="margin-top:0">Titre</label><input id="d-t" type="text" maxlength="80" value="${esc(s.titre)}">
  <div class="row"><button data-a="fav">${s.fav?'Retirer des favoris':'Mettre en favori'}</button><button data-a="dl">Télécharger</button><button data-a="re">Réutiliser</button></div>
  ${s.sig?`<label for="d-m">Modifier cette chanson</label><textarea id="d-m" placeholder="Ce que tu veux changer"></textarea><div class="row" id="d-q"><button>Prolonge la fin de 45 secondes.</button><button>Remplace la batterie, garde tout le reste identique.</button><button>Enlève la voix, garde les instruments identiques.</button></div><button class="main" data-a="mod">Modifier pour ${eur(PRIX['lyria-4'])}</button><p class="dim">Une nouvelle version est créée, celle-ci reste.</p>`:''}
  ${s.texte?'<label>Paroles et structure</label><pre id="d-p"></pre>':''}<label>Consigne envoyée</label><pre id="d-c"></pre>
  <div class="row" style="margin-top:18px"><button data-a="x">Fermer</button><button data-a="sup">Supprimer</button></div>`;
  if(s.texte)$('d-p').textContent=s.texte;$('d-c').textContent=s.consigne;
  $('d-t').onchange=e=>{s.titre=e.target.value.trim()||s.titre;put(s);liste();if(cur===s)$('pt').textContent=s.titre};
  D.onclick=async e=>{
    if(e.target===D)return D.close();
    if(e.target.parentElement?.id==='d-q'){$('d-m').value=e.target.textContent;return}
    const a=e.target.dataset.a;
    if(a==='x')D.close();
    if(a==='fav'){s.fav=!s.fav;put(s);liste();fiche(id)}
    if(a==='dl'){const l=document.createElement('a'),u=URL.createObjectURL(s.blob);l.href=u;l.download=(s.titre.replace(/[^\p{L}\p{N} ._-]/gu,'').trim()||'chanson')+(s.mime.includes('wav')?'.wav':'.mp3');l.click();setTimeout(()=>URL.revokeObjectURL(u),60000)}
    if(a==='re'){D.close();mode='simple';majMode();$('desc').value=s.consigne.replace(/^Create a [^\n]*\n/,'').replace(/\n?Instrumental only, no vocals\.$/,'');$('instru').checked=/Instrumental only/.test(s.consigne);majInstru();vue('creer')}
    if(a==='sup'){if(e.target.textContent!=='Confirmer la suppression'){e.target.textContent='Confirmer la suppression';return}if(cur===s){au.pause();cur=null;$('pl').hidden=true}songs=songs.filter(x=>x!==s);await del(id);D.close();liste()}
    if(a==='mod'){const q=$('d-m').value.trim();if(!q){toast('Écris ce que tu veux changer');return}if(!ls.g('cle')){D.close();vue('regl');return}e.target.disabled=true;
      const data=await blob64(s.blob);D.close();vue('biblio');
      lance({titre:s.titre+' (modifiée)',style:s.style,consigne:q},'lyria-4',[{role:'user',parts:[{text:s.consigne}]},{role:'model',parts:[{inlineData:{mimeType:s.mime,data},thoughtSignature:s.sig}]},{role:'user',parts:[{text:q}]}])}
  };
  if(!D.open)D.showModal()}
$('liste').onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.play)joue(d.play);if(d.open)fiche(d.open);if(d.jx){jobs=jobs.filter(j=>j.id!==d.jx);liste()}};
$('cherche').oninput=liste;$('f-fav').onclick=e=>{fav=!fav;e.target.setAttribute('aria-pressed',fav);e.target.textContent=fav?'Tout voir':'Favoris';liste()};
/* formulaire : ce qui est écrit est gardé */
const CH=['desc','titre','paroles','style','exclure','voix','langue','duree','nb','instru'];
const garde=()=>ls.s('form',JSON.stringify({mode,...Object.fromEntries(CH.map(k=>[k,k==='instru'?$(k).checked:$(k).value]))}));
function majMode(){for(const b of document.querySelectorAll('[data-m]'))b.classList.toggle('on',b.dataset.m===mode);$('m-simple').hidden=mode!=='simple';$('m-avance').hidden=mode!=='avance';majInstru()}
function majInstru(){$('bl-par').hidden=$('bl-voix').hidden=$('instru').checked}
document.querySelector('.seg').onclick=e=>{if(e.target.dataset.m){mode=e.target.dataset.m;majMode();garde()}};
$('v-creer').oninput=()=>{majInstru();cout();garde()};
$('tags').onclick=e=>{if(e.target.tagName!=='BUTTON')return;const t=$('paroles'),p=t.selectionStart,av=t.value.slice(0,p),x=(av&&!av.endsWith('\n')?'\n\n':'')+e.target.textContent+'\n';t.setRangeText(x,p,t.selectionEnd,'end');t.focus();garde()};
$('ref').onchange=async e=>{const f=e.target.files[0];if(!f)return;if(f.size>14e6){toast('Fichier trop lourd : 14 Mo maximum');return}ref={data:await blob64(f),mime:/wav/i.test(f.type+f.name)?'audio/wav':'audio/mpeg'};$('ref-n').textContent=f.name;$('ref-x').hidden=false};
$('ref-x').onclick=()=>{ref=null;$('ref').value='';$('ref-n').textContent='Seulement un son à toi ou que tu as le droit d’utiliser, sans voix.';$('ref-x').hidden=true};
$('cle-ok').onclick=()=>{const k=$('cle').value.trim();if(!k)return;toast(ls.s('cle',k)?'Clé enregistrée':'Ce navigateur refuse d’enregistrer');$('cle').value='';regl()};
$('cle-x').onclick=()=>{ls.s('cle',null);toast('Clé effacée');regl()};
document.querySelector('.tabs').onclick=e=>{if(e.target.dataset.v)vue(e.target.dataset.v)};
addEventListener('beforeunload',e=>{if(jobs.some(j=>!j.err))e.preventDefault()});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){lock=null;veille()}});
try{const f=JSON.parse(ls.g('form'));if(f){mode=f.mode;for(const k of CH)if(f[k]!=null)k==='instru'?$(k).checked=f[k]:$(k).value=f[k]}}catch{}
majMode();cout();
tx('readonly',s=>s.getAll()).then(l=>{songs=l.sort((a,b)=>b.cree-a.cree);liste()}).catch(()=>toast('Ce navigateur bloque la mémoire : les chansons ne seront pas gardées'));
navigator.storage?.persist?.();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js');
}
