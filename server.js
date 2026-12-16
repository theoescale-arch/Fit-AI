#!/usr/bin/env node
/* FIT AI — serveur local sans dépendance (Node 18+).
   Sert l'application et relaie les appels IA vers l'API Anthropic. La clé API reste ICI (variable d'environnement),
   elle n'est jamais envoyée au navigateur. */
const http=require('http'),fs=require('fs'),path=require('path');
const PORT=+process.env.PORT||3000,KEY=process.env.ANTHROPIC_API_KEY||'',MODEL=process.env.ANTHROPIC_MODEL||'claude-sonnet-5-5',
  BASE=process.env.ANTHROPIC_BASE_URL||'https://api.anthropic.com',TOKEN=process.env.APP_TOKEN||'';
const ROOT=__dirname,OK=new Set(['index.html','app.js','foods.js','train.js','extras.js','sw.js','manifest.json','icon-192.png','icon-512.png','apple-touch-icon.png']);
const MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.png':'image/png'};
const hits=new Map();
function limited(ip){const n=Date.now(),a=(hits.get(ip)||[]).filter(t=>n-t<60000);a.push(n);hits.set(ip,a);return a.length>30}
function send(res,code,obj){res.writeHead(code,{'content-type':'application/json'});res.end(JSON.stringify(obj))}
function body(req,max=9e6){return new Promise((ok,ko)=>{let n=0,b=[];req.on('data',c=>{n+=c.length;if(n>max){ko(new Error('trop volumineux'));req.destroy()}else b.push(c)});req.on('end',()=>{try{ok(JSON.parse(Buffer.concat(b).toString()||'{}'))}catch(e){ko(new Error('JSON invalide'))}});req.on('error',ko)})}
async function claude(system,messages,max=900){
  if(!KEY){const e=new Error('Clé API absente : définissez ANTHROPIC_API_KEY');e.code=503;throw e}
  const r=await fetch(BASE+'/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':KEY,'anthropic-version':'2023-06-01'},body:JSON.stringify({model:MODEL,max_tokens:max,system,messages})});
  const j=await r.json();if(!r.ok){const e=new Error((j.error&&j.error.message)||'erreur API');e.code=502;throw e}
  return (j.content||[]).filter(b=>b.type==='text').map(b=>b.text).join('\n')}
function json(t){const m=t.match(/\{[\s\S]*\}/);if(!m)throw new Error('réponse IA illisible');return JSON.parse(m[0])}
const COACH=`Tu es le coach sportif et nutritionnel de l'application FIT AI. Réponds en français, de façon concise (mobile).
Règles strictes : 1) Appuie-toi uniquement sur les données fournies dans le contexte ; n'invente jamais d'aliments consommés, de performances ni de valeurs nutritionnelles. 2) Distingue toujours données déclarées, issues d'une base alimentaire, calculées et estimées. 3) Ne réagis pas à une seule pesée, raisonne sur les tendances. 4) Tout changement important (calories, macros, programme) est une proposition que l'utilisateur doit valider dans l'application. 5) Ne donne pas de conseil médical ; ne propose jamais de restriction calorique excessive ; en cas de symptôme ou de trouble alimentaire, oriente vers un professionnel de santé. 6) Si une donnée manque, dis-le et demande-la.`;
async function api(req,res,url){
  if(req.method!=='POST')return send(res,405,{error:'méthode'});
  if(TOKEN&&req.headers['x-app-token']!==TOKEN)return send(res,401,{error:'code d\'accès invalide'});
  if(limited(req.socket.remoteAddress))return send(res,429,{error:'trop de requêtes'});
  const b=await body(req);
  if(url==='/api/chat'){
    const msgs=(b.messages||[]).slice(-10).map(m=>({role:m.role==='assistant'?'assistant':'user',content:String(m.content).slice(0,2000)}));
    if(!msgs.length||msgs[0].role!=='user')return send(res,400,{error:'messages invalides'});
    return send(res,200,{text:await claude(COACH+'\n\nDonnées de l\'utilisateur (JSON, consenties) :\n'+JSON.stringify(b.context||{}).slice(0,12000),msgs,700)})}
  if(url==='/api/recipe'){
    const foods=(b.foods||[]).map(f=>f[0]+' = '+f[1]).join('\n'),q=b.request||{};
    const t=await claude(`Tu es un chef nutritionniste. Compose UNE recette en choisissant UNIQUEMENT des ingrédients de cette liste (id = nom) :\n${foods}\nNe donne AUCUNE valeur nutritionnelle : l'application les calcule. Respecte strictement allergies, intolérances, aliments détestés et régime. Réponds uniquement par un JSON : {"name":string,"prep":minutes,"cook":minutes,"steps":[string],"ingredients":[{"id":string,"grams":number}]}. Quantités en grammes pour 1 portion, visant environ ${+q.kcal||600} kcal et ${+q.prot||40} g de protéines.`,
      [{role:'user',content:JSON.stringify(q).slice(0,3000)}],900);
    return send(res,200,json(t))}
  if(url==='/api/vision'){
    const img=String(b.image||'');if(!img||img.length>8e6)return send(res,400,{error:'image invalide'});
    const content=[{type:'image',source:{type:'base64',media_type:'image/jpeg',data:img}}];
    if(b.kind==='label'){content.push({type:'text',text:'Lis le tableau de valeurs nutritionnelles de cette étiquette. Réponds uniquement par un JSON : {"name":string|null,"brand":string|null,"unit":"g"|"ml","per100":{"kcal":number,"p":number,"c":number,"f":number,"fi":number,"su":number,"salt":number}}. Valeurs POUR 100 g/ml telles qu\'imprimées ; si seule la colonne « par portion » existe, convertis-la pour 100 g avec la taille de portion indiquée. N\'invente rien : mets null pour ce qui est illisible (per100.kcal à null si illisible).'});
      return send(res,200,json(await claude('Tu extrais fidèlement du texte imprimé. Tu ne devines jamais.',[{role:'user',content}],500)))}
    const foods=(b.foods||[]).map(f=>f[0]+' = '+f[1]).join('\n');
    content.push({type:'text',text:`Identifie les aliments de cette assiette et estime le poids de chaque portion en grammes (état tel que visible). Pour chaque aliment, utilise l'id de cette liste s'il y correspond, sinon id=null avec un nom :\n${foods}\nRéponds uniquement par un JSON : {"items":[{"id":string|null,"name":string,"grams":number}]}. Il s'agit d'estimations ; n'ajoute aucune valeur nutritionnelle.`});
    return send(res,200,json(await claude('Tu estimes visuellement des portions alimentaires avec prudence.',[{role:'user',content}],600)))}
  send(res,404,{error:'inconnu'})}
http.createServer(async(req,res)=>{
  try{const url=req.url.split('?')[0];
    if(url==='/api/health')return send(res,200,{ok:true,ai:!!KEY,token:!!TOKEN});
    if(url.startsWith('/api/'))return await api(req,res,url);
    const f=url==='/'?'index.html':url.slice(1);
    if(!OK.has(f)){res.writeHead(404);return res.end('Introuvable')}
    fs.readFile(path.join(ROOT,f),(e,d)=>{if(e){res.writeHead(404);return res.end('Introuvable')}res.writeHead(200,{'content-type':MIME[path.extname(f)]||'application/octet-stream','cache-control':'no-cache'});res.end(d)})
  }catch(e){send(res,e.code&&e.code>=400?e.code:500,{error:e.message})}
}).listen(PORT,()=>console.log(`FIT AI sur http://localhost:${PORT} — IA ${KEY?'activée ('+MODEL+')':'désactivée (ANTHROPIC_API_KEY absente : mode local)'}`));
