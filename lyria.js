// Appel à Lyria (API Gemini, generateContent v1beta). Doc : https://aistudio.google.com/docs/music-generation
const URL_API='https://generativelanguage.googleapis.com/v1beta/models/';
const PRIX={'lyria-4':.10,'lyria-3-clip-preview':.04};
const TAGS={intro:'Intro',couplet:'Verse',refrain:'Chorus',pont:'Bridge',fin:'Outro'};
function consigne(f){
  const L=[f.duree?`Create a ${f.duree}-minute song.`:'Create a short clip.'];
  if(f.mode==='simple')L.push(f.desc.trim());
  else{
    if(f.ref)L.push('Using the groove, mood and sound palette of the attached instrumental reference, compose a new original piece.');
    if(f.style.trim())L.push('Style: '+f.style.trim());
    if(f.exclure.trim())L.push('Avoid: '+f.exclure.trim());
    if(!f.instru){if(f.voix)L.push('Vocals: '+f.voix+'.');if(f.langue)L.push('Sung in '+f.langue+'.')}
  }
  if(f.instru)L.push('Instrumental only, no vocals.');
  else if(f.mode==='avance')L.push(f.paroles.trim()?'Lyrics:\n\n'+f.paroles.trim().replace(/\[(intro|couplet|refrain|pont|fin)(\s*\d*)\]/gi,(m,a,b)=>`[${TAGS[a.toLowerCase()]}${b}]`):'Write original lyrics.');
  return L.join('\n');
}
class Err extends Error{}
async function lyria(cle,modele,contents){
  let r;
  try{r=await fetch(URL_API+modele+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':cle},body:JSON.stringify({contents}),signal:AbortSignal.timeout(330000)})}
  catch(e){throw new Err(e.name==='TimeoutError'?'Google n’a pas répondu en 5 minutes.':'Connexion coupée. Vérifie Internet et garde l’appli ouverte pendant la création.')}
  const j=await r.json().catch(()=>({}));
  if(!r.ok){const m=j.error?.message||'';throw new Err(/api key/i.test(m)||r.status===401?'Clé Google refusée. Vérifie-la dans Réglages.':r.status===403?'Google refuse l’accès. Vérifie que la facturation est active.':r.status===429?'Limite atteinte chez Google : quota, crédit ou plafond. Réessaie plus tard ou vérifie la facturation.':r.status>=500?'Google a un problème en ce moment. Réessaie.':'Erreur Google '+r.status+' : '+m)}
  const parts=j.candidates?.[0]?.content?.parts||[],audio=parts.find(p=>p.inlineData?.data);
  if(!audio){const q=j.promptFeedback?.blockReason||j.candidates?.[0]?.finishReason;
    throw new Err(q==='RECITATION'?'Refusé : les paroles ou la musique ressemblent trop à une œuvre existante.':q&&q!=='STOP'?'Refusé par les filtres de Google. Décris un style sans nommer d’artiste, et n’envoie pas d’audio avec de la voix.':'Google n’a pas renvoyé de musique. Réessaie.')}
  return {data:audio.inlineData.data,mime:audio.inlineData.mimeType||'audio/mpeg',sig:audio.thoughtSignature||null,texte:parts.filter(p=>p.text&&!p.thought).map(p=>p.text).join('\n').trim()};
}
const b64blob=async(d,m)=>{const s=atob(d),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return new Blob([u],{type:m})};
const blob64=b=>new Promise((ok,ko)=>{const f=new FileReader();f.onload=()=>ok(f.result.split(',')[1]);f.onerror=ko;f.readAsDataURL(b)});
