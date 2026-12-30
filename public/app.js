const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const INIT=JSON.parse($('#init').textContent);
const IC={pin:'<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',bld:'<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M9 7h1M14 7h1M9 11h1M14 11h1M9 15h1M14 15h1M11 21v-3h2v3"/>',bowl:'<path d="M4 11h16a8 8 0 0 1-16 0zM9 7c0-2 2-2 2-4M13 7c0-2 2-2 2-4"/>',tro:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M9 20h6"/>',fork:'<path d="M7 3v8M5 3v4a2 2 0 0 0 4 0V3M7 11v10M16 21V3c-2 1-3 4-3 8h3"/>',ig:'<rect x="4" y="4" width="16" height="16" rx="4"/><circle cx="12" cy="12" r="3.5"/><circle cx="16.8" cy="7.2" r=".6"/>',web:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',tel:'<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z"/>',map:'<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>',srch:'<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',trash:'<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',share:'<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 11l7.6-3.8M8.2 13l7.6 3.8"/>',chev:'<path d="M6 9l6 6 6-6"/>',eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',store:'<path d="M4 9l1.5-5h13L20 9M4 9v11h16V9M4 9h16M9 20v-6h6v6"/>'};
const ic=k=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const FILTERS=[['barrio','Barrio / Zona','bld','Todos'],['tipos','Tipo de comida','bowl','Todos'],['distinciones','Distinciones','tro','Todas'],['estilos','Estilo de Resto','fork','Todos']];
const CFG_F=[['tagline','Frase bajo el logo'],['notice','Aviso bajo la grilla (dejalo vacío para que no aparezca)'],['eventInfo','Línea del evento (opcional)'],['footer','Texto del pie']];
const R_F=[['name','Nombre'],['barrio','Barrio'],['address','Dirección'],['tipos','Tipo de comida (separado por comas)','list'],['estilos','Estilo de resto (separado por comas)','list'],['distinciones','Distinciones (separado por comas)','list'],['instagram','Instagram (@usuario)'],['web','Web (https://…)'],['phone','Teléfono'],['maps','Enlace de Google Maps (opcional)'],['description','Descripción','ta']];
let cfg={...INIT.config},rests=INIT.restaurants.map(r=>({...r}));
let isAdmin=!!INIT.admin,mode='';
let sel={barrio:new Set(),tipos:new Set(),distinciones:new Set(),estilos:new Set()},q='',openF=null;
let impText='',impRows=[];
let tab='rest',editing=null,draft=null,delAsk=null,status='',statusErr=false,busy=false,cfgDirty=false;

const arr=v=>Array.isArray(v)?v.map(String).filter(Boolean):String(v||'').split(',').map(s=>s.trim()).filter(Boolean);
const vals=(r,k)=>k==='barrio'?(r.barrio?[r.barrio]:[]):arr(r[k]);
const href=v=>{v=String(v||'').trim();return /^https:\/\//i.test(v)?v:''};
const igH=v=>String(v||'').trim().replace(/^https:\/\/(www\.)?instagram\.com\//i,'').replace(/^@/,'').replace(/[^\w.]/g,'');
const igUrl=v=>igH(v)?'https://www.instagram.com/'+igH(v)+'/':'';
const mapsUrl=r=>href(r.maps)||(r.address?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(r.address+', Madrid'):'');
const blob=id=>'/img/'+encodeURIComponent(id);
const visible=()=>rests.filter(r=>r.visible!==false).sort((a,b)=>(a.order??0)-(b.order??0)||String(a.name).localeCompare(b.name));
const rid=id=>'r-'+String(id).replace(/[^A-Za-z0-9-]/g,'');

function art(tipos,seed){
  const t=arr(tipos).join(' ');const n=[...String(seed||'x')].reduce((a,c)=>a+c.charCodeAt(0),0);
  const cat=/Parrilla|Carne|Sandwich/.test(t)?'grill':/Empanada/.test(t)?'emp':/Pizza/.test(t)?'piz':/Helad/.test(t)?'ice':/Pasteler|Panader/.test(t)?'alf':/Café/.test(t)?'cafe':'wine';
  const P={grill:['#3a1408','#b5420f'],emp:['#f3c46b','#d98a2b'],piz:['#7a2a14','#c2522a'],ice:['#f6d8e2','#9fd4e6'],alf:['#f4e1cf','#d9b48f'],cafe:['#3d2417','#8a5a3c'],wine:['#2a0d1c','#7d2236']}[cat];
  let s='';
  if(cat==='grill'){for(let i=0;i<9;i++)s+=`<circle cx="${(i*53+n)%420}" cy="${200+(i*29%50)}" r="${18+i%3*10}" fill="#ff9a3c" opacity=".5" filter="url(#b${n})"/>`;for(let i=0;i<10;i++)s+=`<line x1="${-40+i*50}" y1="20" x2="${20+i*50}" y2="280" stroke="#1a0a04" stroke-width="7" opacity=".85"/>`;s+=`<path d="M120 120q60-40 150-10q40 30-10 70q-90 30-140-10q-30-25 0-50z" fill="#7a2410"/><path d="M135 128q55-30 125-6q30 22-8 50q-80 22-118-8q-22-18 1-36z" fill="#a63a1c"/><path d="M150 140q40-12 80 0" stroke="#f3c6a8" stroke-width="5" fill="none" opacity=".7"/>`}
  else if(cat==='emp'){for(let i=0;i<3;i++){const x=80+i*130,y=160+(i%2)*25;s+=`<path d="M${x-62} ${y}a62 62 0 0 1 124 0z" fill="#c9792a"/><path d="M${x-58} ${y-4}a58 58 0 0 1 116 0z" fill="#e8a74b"/>`;for(let k=0;k<9;k++){const a=Math.PI*(k/8);s+=`<circle cx="${(x-60*Math.cos(a)).toFixed(1)}" cy="${(y-60*Math.sin(a)).toFixed(1)}" r="7" fill="#b9661f"/>`}}}
  else if(cat==='piz'){s+=`<circle cx="210" cy="140" r="112" fill="#e9b04c"/><circle cx="210" cy="140" r="98" fill="#ffd86b"/>`;for(let i=0;i<8;i++){const a=i*Math.PI/4;s+=`<line x1="210" y1="140" x2="${(210+98*Math.cos(a)).toFixed(1)}" y2="${(140+98*Math.sin(a)).toFixed(1)}" stroke="#d99a3a" stroke-width="3"/><circle cx="${(210+58*Math.cos(a+.4)).toFixed(1)}" cy="${(140+58*Math.sin(a+.4)).toFixed(1)}" r="9" fill="#2c5f2d"/>`}}
  else if(cat==='cafe'){s+=`<ellipse cx="210" cy="205" rx="120" ry="26" fill="#f4e3cf"/><path d="M140 115h140v50q0 50-70 50t-70-50z" fill="#fff"/><path d="M280 130q40 0 30 30q-6 18-30 16" stroke="#fff" stroke-width="10" fill="none"/><ellipse cx="210" cy="117" rx="70" ry="12" fill="#a8774f"/>`;for(let i=0;i<3;i++)s+=`<path d="M${185+i*25} 95q-10-20 0-38q10-18 0-36" stroke="#f4e3cf" stroke-width="5" fill="none" opacity=".6"/>`}
  else if(cat==='ice'){s+=`<path d="M170 140l40 120l40-120z" fill="#d9a15a"/><path d="M178 150h64M186 175h48M194 200h32" stroke="#b97d38" stroke-width="3"/><circle cx="210" cy="118" r="44" fill="#c58a4a"/><circle cx="186" cy="86" r="34" fill="#fff4dc"/><circle cx="236" cy="84" r="32" fill="#f7a6b9"/>`}
  else if(cat==='alf'){for(let i=0;i<3;i++){const y=190-i*40;s+=`<ellipse cx="210" cy="${y+16}" rx="96" ry="22" fill="#4a2614"/><rect x="114" y="${y-6}" width="192" height="22" fill="#5b2f18"/><ellipse cx="210" cy="${y-6}" rx="96" ry="22" fill="#6e3b1f"/>`}s+=`<path d="M140 104q35 18 70 0q35-18 70 0" stroke="#fff" stroke-width="5" fill="none" opacity=".8"/>`}
  else {s+=`<rect x="150" y="60" width="44" height="170" rx="16" fill="#1a0b10"/><rect x="162" y="30" width="20" height="40" fill="#1a0b10"/><rect x="152" y="120" width="40" height="50" fill="#d9a7b8"/><path d="M240 110h70q0 70-35 75q-35-5-35-75z" fill="#fff" opacity=".85"/><path d="M244 140h62q-4 40-31 42q-27-2-31-42z" fill="#7d1530"/><rect x="272" y="185" width="6" height="40" fill="#fff" opacity=".85"/><ellipse cx="275" cy="228" rx="26" ry="6" fill="#fff" opacity=".85"/>`}
  return `<svg viewBox="0 0 420 280" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="g${n}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${P[0]}"/><stop offset="1" stop-color="${P[1]}"/></linearGradient><filter id="b${n}"><feGaussianBlur stdDeviation="9"/></filter></defs><rect width="420" height="280" fill="url(#g${n})"/>${s}</svg>`;
}
const pic=r=>r.photoId?`<img src="${blob(r.photoId)}" alt="${esc(r.name)}" loading="lazy">`:art(r.tipos,r.name);
const brand=()=>`<span class="brand"><img src="${cfg.logoId?blob(cfg.logoId):'/logo.png'}" alt="Visit Foodie Buenos Aires" width="180" height="60"></span>`;

/* ---------- buscador ---------- */
function matches(r,skip){
  for(const [k] of FILTERS){if(k===skip||!sel[k].size)continue;if(!vals(r,k).some(v=>sel[k].has(v)))return false}
  const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const t=normalize(q.trim());return !t||normalize([r.name,r.barrio,...arr(r.tipos)].join(' ')).includes(t);
}
function campaignTitle(){
  const text=String(cfg.tagline||'').trim();
  const parts=text.match(/^(.*?)\s*·\s*(\d.+)$/);
  const title=parts?parts[1]:text;
  const lines=title.match(/^(Semana Foodie)\s+(.+)$/i);
  return {html:lines?`<span>${esc(lines[1])}</span><span>${esc(lines[2])}</span>`:esc(title),date:parts?parts[2]:''};
}
function benefitText(r){
  const description=String(r.description||'').trim();
  const match=description.match(/^Beneficio durante la Semana Foodie:\s*(.+?)(?:\n|$)/i);
  return match?match[1]:'';
}
function search(){
  const title=campaignTitle();
  const notice=String(cfg.notice||'');
  const updating=/^Listado en actualización\.\s*/i.test(notice);
  const noticeText=notice.replace(/^Listado en actualización\.\s*/i,'');
  const types=[...new Set(visible().flatMap(r=>arr(r.tipos)))];
  return `<header class="top foodie-hero"><div class="hero-content wrap"><a class="hero-logo" href="#" aria-label="Inicio">${brand()}</a><h1>${title.html}</h1>${title.date?`<div class="date-pill">${esc(title.date)}</div>`:''}${cfg.eventInfo?`<p class="event">${esc(cfg.eventInfo)}</p>`:''}</div></header>
  <main class="wrap foodie-main">${noticeText?`<p class="foodie-notice">${esc(noticeText)}</p>`:''}
  <div class="bar"><div><h2>Explora los establecimientos</h2><div class="results-info"><span class="count" id="count"></span>${updating?' · Listado en actualización':''}</div></div><button class="obtn" id="share">${ic('share')}<span>Compartir</span></button></div>
  <div class="sbox foodie-search">${ic('srch')}<input id="q" type="search" placeholder="Nombre, barrio o tipo de comida" value="${esc(q)}" aria-label="Buscar por nombre, barrio o tipo de comida"></div>
  ${types.length?`<div class="category-tabs" aria-label="Tipo de comida"><button class="category-chip ${sel.tipos.size?'':'active'}" data-category="" aria-pressed="${!sel.tipos.size}">Todos</button>${types.map(type=>`<button class="category-chip ${sel.tipos.has(type)?'active':''}" data-category="${esc(type)}" aria-pressed="${sel.tipos.has(type)}">${esc(type)}</button>`).join('')}</div>`:''}
  <div class="filters">${FILTERS.map(([k,l,i,all])=>`<div class="fl"><span>${ic(i)} ${l}</span><button class="dd ${sel[k].size?'on':''}" data-f="${k}" aria-haspopup="dialog"><span>${sel[k].size?esc([...sel[k]].join(', ')):all}</span>${ic('chev')}</button></div>`).join('')}
   <button class="clr" id="clr" aria-label="Limpiar filtros" title="Limpiar filtros">${ic('trash')}</button></div>
  <div class="grid" id="grid"></div></main>
  <footer>${esc(cfg.footer)}<a class="admlink" href="#admin">Administrar</a></footer>`;
}
function cardHtml(r){
  const e=arr(r.estilos),d=arr(r.distinciones),benefit=benefitText(r);
  return `<article class="card foodie-card">${r.photoId?`<a class="ph" href="#${rid(r.id)}" aria-label="${esc(r.name)}">${pic(r)}</a>`:''}<div class="cb">
  ${arr(r.tipos).length?`<div class="tipos">${esc(arr(r.tipos).join(', '))}</div>`:''}<h3><a href="#${rid(r.id)}">${esc(r.name)}</a></h3><span class="zone">${ic('pin')}${esc(r.barrio)}</span>
  ${e.length?`<div class="est">${ic('fork')} Estilo: <b>${esc(e.join(', '))}</b></div>`:''}
  ${d.length?`<div class="badges">${d.map(x=>`<span class="bd">${esc(x)}</span>`).join('')}</div>`:''}
  ${benefit?`<div class="benefit"><small>Beneficio confirmado</small><strong>${esc(benefit)}</strong></div>`:/^Beneficio pendiente de confirmar/i.test(String(r.description||''))?`<p class="benefit-pending">Beneficio pendiente de confirmar</p>`:''}
  <a class="view-detail" href="#${rid(r.id)}">Ver ficha <span aria-hidden="true">→</span></a></div></article>`;
}
function paintGrid(){
  const list=visible().filter(r=>matches(r));
  $('#count').textContent=list.length+(list.length===visible().length?(list.length===1?' participante':' participantes'):(list.length===1?' encontrado':' encontrados'));
  $('#grid').innerHTML=list.length?list.map(cardHtml).join(''):`<div class="empty">${rests.length?'No hay restaurantes con esos filtros.':'Pronto vas a encontrar acá los restaurantes participantes.'}</div>`;
}
function offcanvas(){
  const oc=$('#oc');if(!openF){oc.classList.remove('on');oc.innerHTML='';return}
  const [k,l,i]=FILTERS.find(f=>f[0]===openF);const cnt=new Map();
  visible().filter(r=>matches(r,k)).forEach(r=>vals(r,k).forEach(v=>cnt.set(v,(cnt.get(v)||0)+1)));
  const all=[...new Set(visible().flatMap(r=>vals(r,k)))].sort((a,b)=>a.localeCompare(b));
  oc.innerHTML=`<div class="sh" data-close="1"></div><div class="pn" role="dialog" aria-label="${l}"><div class="hd"><span>${ic(i)} ${l}</span><button class="xb" data-close="1" aria-label="Cerrar">✕</button></div>
  <div class="ls">${all.length?all.map(v=>`<label class="ck"><input type="checkbox" data-v="${esc(v)}" ${sel[k].has(v)?'checked':''}> ${esc(v)} <em>${cnt.get(v)||0}</em></label>`).join(''):'<p class="hint">Todavía no hay opciones cargadas.</p>'}</div>
  <div class="ft"><button class="btn" data-close="1">Ver resultados</button><button class="btn o" id="fclr">Quitar</button></div></div>`;
  oc.classList.add('on');
}

/* ---------- ficha ---------- */
function detail(r){
  const t=arr(r.tipos),e=arr(r.estilos),d=arr(r.distinciones),benefit=benefitText(r),others=visible().filter(x=>x.barrio===r.barrio&&x.id!==r.id).slice(0,4);
  const ig=igUrl(r.instagram),web=href(r.web),mp=mapsUrl(r),B=String(r.barrio||'').toUpperCase();
  const info=[ig&&`<div class="irow"><i>${ic('ig')}</i><div><small>Instagram oficial</small><a href="${esc(ig)}" target="_blank" rel="noopener">@${esc(igH(r.instagram))}</a></div></div>`,web&&`<div class="irow"><i>${ic('web')}</i><div><small>Sitio web</small><a href="${esc(web)}" target="_blank" rel="noopener">${esc(web.replace(/^https:\/\/(www\.)?/i,'').replace(/\/$/,''))}</a></div></div>`,r.phone&&`<div class="irow"><i>${ic('tel')}</i><div><small>Teléfono</small><strong>${esc(r.phone)}</strong></div></div>`,r.address&&`<div class="irow"><i>${ic('pin')}</i><div><small>Dirección</small><strong>${esc(r.address)}</strong></div></div>`].filter(Boolean).join('');
  return `<div class="hbar"><div class="wrap"><a href="#">${brand()}</a><a class="obtn" href="#">VOLVER</a></div></div>
  <div class="wrap"><nav class="crumb"><a href="#">Inicio</a><span>/</span><a href="#" data-bar="${esc(r.barrio)}">${esc(B)}</a><span>/</span><b>${esc(r.name)}</b></nav>
  ${r.photoId?`<div class="big"><div class="blur"><img src="${blob(r.photoId)}" alt=""></div><img src="${blob(r.photoId)}" alt="${esc(r.name)}"></div>`: ''}
  <div class="cols"><section class="box"><h2>${esc(r.name)}</h2><ul class="facts">
   ${r.address?`<li>${ic('pin')}<span><b>Dirección:</b> ${esc(r.address)}</span></li>`:''}${r.barrio?`<li>${ic('bld')}<span><b>Barrio:</b> ${esc(B)}</span></li>`:''}
   ${t.length?`<li>${ic('bowl')}<span><b>Tipo de cocina:</b> ${esc(t.join(', '))}</span></li>`:''}${d.length?`<li>${ic('tro')}<span><b>Distinciones:</b>${d.map(x=>`<span class="bd">${esc(x)}</span>`).join('')}</span></li>`:''}
   ${e.length?`<li>${ic('fork')}<span><b>Estilo:</b> ${esc(e.join(', '))}</span></li>`:''}</ul>
   ${benefit?`<div class="benefit detail-benefit"><small>Beneficio confirmado</small><strong>${esc(benefit)}</strong></div>`: ''}
   ${r.description&&(!benefit||String(r.description).includes('\n'))?`<div class="desc">${String(r.description).split(/\n\s*\n/).map(p=>`<p>${esc(p)}</p>`).join('')}</div>`:''}
   ${mp?`<div class="lbl">Ubicación en el mapa</div><a class="mapbtn" href="${esc(mp)}" target="_blank" rel="noopener">${ic('map')} Ver en Google Maps</a>`:''}</section>
  <aside class="box info"><h4>${ic('store')} Información del local</h4>${info||'<p class="hint">Sin datos de contacto cargados.</p>'}</aside></div>
  ${others.length?`<section class="others"><h3>${ic('store')} Otros restaurantes en ${esc(B)}</h3><div class="mini">${others.map(o=>`<a class="card" href="#${rid(o.id)}">${o.photoId?`<span class="ph">${pic(o)}</span>`:''}<div class="cb">${arr(o.tipos).length?`<span><span class="bd b">${esc(arr(o.tipos).join(', '))}</span></span>`:''}<b>${esc(o.name)}</b><span class="ad">${esc(o.address)}</span></div></a>`).join('')}</div></section>`:''}
  </div><footer>${esc(cfg.footer)}</footer>`;
}

/* ---------- admin ---------- */
function field([k,label,kind],obj,pre){
  const id=pre+k,v=kind==='list'?arr(obj[k]).join(', '):(obj[k]??'');
  if(kind==='ta')return `<label class="full" for="${id}">${label}<textarea id="${id}" data-k="${k}">${esc(v)}</textarea></label>`;
  return `<label for="${id}">${label}<input id="${id}" data-k="${k}" ${kind==='list'?'data-list="1"':''} value="${esc(v)}"${k==='name'?' required':''}>${kind==='list'?`<span class="hint">Ya usados: ${esc([...new Set(rests.flatMap(r=>arr(r[k])))].slice(0,14).join(', ')||'ninguno')}</span>`:''}</label>`;
}
function adminView(){
  const sorted=[...rests].sort((a,b)=>(a.order??0)-(b.order??0));
  const head=`<div class="hbar"><div class="wrap">${brand()}<span style="display:flex;gap:8px"><a class="obtn" href="#">Ver la guía</a>${isAdmin?'<button class="obtn" id="logout">Salir</button>':''}</span></div></div><div class="wrap admin"><h1>Panel de administración</h1><p class="hint" style="font-size:14px">Lo que guardes acá se ve al instante en la guía.</p>
   <div class="tabs"><button class="btn ${tab==='rest'?'':'o'}" data-tab="rest">Restaurantes (${rests.length})</button><button class="btn ${tab==='cfg'?'':'o'}" data-tab="cfg">Textos y logo</button><button class="btn ${tab==='imp'?'':'o'}" data-tab="imp">Importar planilla</button></div>
   <div class="status ${statusErr?'err':''}" id="status" role="status">${esc(status)}</div>`;
  if(!isAdmin)return `<div class="hbar"><div class="wrap"><a href="#">${brand()}</a><a class="obtn" href="#">Ver la guía</a></div></div><div class="wrap admin"><form class="form login" id="loginForm" style="max-width:420px;margin:40px auto;grid-template-columns:1fr"><h1 style="margin:0">Panel de administración</h1><label for="pw">Contraseña<input id="pw" type="password" autocomplete="current-password" required></label><div class="status ${statusErr?'err':''}" id="status" role="status">${esc(status)}</div><button class="btn" ${busy?'disabled':''}>Entrar</button></form></div>`;
  if(tab==='imp'&&impText&&!busy)buildImport();
  if(tab==='imp')return head+`<div class="form" style="grid-template-columns:1fr"><div><b style="font-size:15px">Carga masiva desde la planilla</b><p class="hint" style="font-size:13.5px;margin:6px 0 0">En Google Sheets seleccioná las filas con datos incluyendo la fila de títulos, copiá y pegá acá. También podés subir la pestaña descargada como CSV. Si un nombre ya existe, se actualiza ese restaurante (la foto se conserva).</p></div>
   <label for="impText">Filas copiadas de la planilla<textarea id="impText" style="min-height:160px;font-size:13px" placeholder="Nombre	Barrio	Dirección	…">${esc(impText)}</textarea></label>
   <label>O subí un archivo CSV<input type="file" id="impFile" accept=".csv,.tsv,text/csv,text/plain"></label>
   ${impRows.length?`<div><b>${impRows.filter(r=>r._st!=='skip').length} para importar</b> <span class="hint">(${impRows.filter(r=>r._st==='new').length} nuevos, ${impRows.filter(r=>r._st==='upd').length} actualizan, ${impRows.filter(r=>r._st==='skip').length} se omiten)</span>
   <div class="rows" style="margin-top:10px;max-height:320px;overflow:auto">${impRows.map(r=>`<div class="row" style="grid-template-columns:110px minmax(0,1fr)"><span class="bd ${r._st==='new'?'b':''}">${r._st==='new'?'Nuevo':r._st==='upd'?'Actualiza':'Se omite'}</span><div><b style="font-size:17px">${esc(r.name||'(sin nombre)')}</b><span class="est">${esc(r.barrio||'falta barrio')} · ${esc(arr(r.tipos).join(', '))}</span></div></div>`).join('')}</div></div>
   <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" id="impGo" ${busy?'disabled':''}>Importar ${impRows.filter(r=>r._st!=='skip').length} restaurantes</button><button class="btn o" id="impClear">Limpiar</button></div>`:(impText?'<p class="hint">No encontré filas válidas. Revisá que la primera fila tenga los títulos de la planilla.</p>':'')}</div></div>`;
  if(tab==='cfg')return head+`<form class="form" id="cfgForm">${CFG_F.map(f=>field(f,cfg,'c_')).join('')}
   <div class="full prev"><span style="background:var(--bg);padding:12px;border-radius:6px">${brand()}</span><label>Reemplazar logo (PNG)<input type="file" accept="image/png,image/jpeg,image/webp" id="logoFile"><span class="hint">Si no subís otro, se usa el logo de Visit Foodie Buenos Aires.</span>${cfg.logoId?'<button type="button" class="btn o" id="logoRm">Quitar logo</button>':''}</label></div>
   <div class="full"><button class="btn" ${busy?'disabled':''}>Guardar textos</button></div></form></div>`;
  const form=draft?`<form class="form" id="rForm"><h2 class="full" style="font:300 28px Jost,sans-serif">${editing==='new'?'Nuevo restaurante':'Editar: '+esc(draft.name)}</h2>
   ${R_F.map(f=>field(f,draft,'r_')).join('')}
   <label class="chk"><input type="checkbox" data-k="visible" ${draft.visible!==false?'checked':''}> Visible en la guía</label>
   <div class="full prev"><span class="ph">${pic(draft)}</span><label>Foto (JPG o PNG, horizontal)<input type="file" accept="image/jpeg,image/png,image/webp" id="rFile"><span class="hint">Sin foto se muestra una ilustración según el tipo de comida.</span>${draft.photoId?'<button type="button" class="btn o" id="rPhotoRm">Quitar foto</button>':''}</label></div>
   <div class="full" style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" ${busy?'disabled':''}>Guardar restaurante</button><button type="button" class="btn o" id="rCancel">Cancelar</button></div></form>`:'';
  return head+`<p><button class="btn" id="rNew">+ Nuevo restaurante</button></p>${editing==='new'?form:''}
   <div class="rows">${sorted.map((r,i)=>`<div class="row"><span class="ph">${pic(r)}</span><div><b>${esc(r.name)}</b><span class="est">${esc(r.barrio)} · ${esc(arr(r.tipos).join(', '))}${r.visible===false?' · oculto':''}</span></div>
    <div class="ra"><button class="ib" data-act="up" data-id="${esc(r.id)}" ${i?'':'disabled'} aria-label="Subir">↑</button><button class="ib" data-act="down" data-id="${esc(r.id)}" ${i<sorted.length-1?'':'disabled'} aria-label="Bajar">↓</button>
    <button class="ib ${r.visible===false?'off':''}" data-act="vis" data-id="${esc(r.id)}" aria-label="Mostrar u ocultar" title="${r.visible===false?'Oculto':'Visible'}">${ic('eye')}</button>
    <button class="btn o" data-act="edit" data-id="${esc(r.id)}">Editar</button><button class="btn o" data-act="del" data-id="${esc(r.id)}">Eliminar</button></div>
    ${delAsk===r.id?`<div class="confirm">¿Eliminar «${esc(r.name)}»? No se puede deshacer. <button class="btn d" data-act="delok" data-id="${esc(r.id)}">Sí, eliminar</button><button class="btn o" data-act="delno">Cancelar</button></div>`:''}</div>${editing===r.id?form:''}`).join('')}</div></div>`;
}
const say=(m,err)=>{status=m;statusErr=!!err;const s=$('#status');if(s){s.textContent=m;s.className='status'+(err?' err':'')}};
const errMsg=e=>e?.status===401?'Tu sesión venció. Volvé a entrar.':(e?.message||'No se pudo guardar. Probá de nuevo.');
async function api(method,path,body,raw){
  const r=await fetch(path,{method,headers:raw?{'Content-Type':raw,'X-Guia':'1'}:{'Content-Type':'application/json','X-Guia':'1'},body:raw?body:body===undefined?undefined:JSON.stringify(body),credentials:'same-origin'});
  let j=null;try{j=await r.json()}catch{}
  if(r.status===401&&path!=='/api/login'){isAdmin=false}
  if(!r.ok){const e=new Error(j?.error||'No se pudo guardar. Probá de nuevo.');e.status=r.status;throw e}
  return j;
}
async function reload(){const d=await api('GET','/api/data');cfg={...cfg,...d.config};rests=d.restaurants;isAdmin=!!d.admin;$('#adminBtn').hidden=!isAdmin;
  if(editing&&editing!=='new'&&!rests.some(r=>r.id===editing)){editing=null;draft=null}}
function shrink(file,max,type){return new Promise((ok,no)=>{const u=URL.createObjectURL(file),im=new Image();im.onload=()=>{URL.revokeObjectURL(u);const k=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);const x=c.getContext('2d');if(type==='image/jpeg'){x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height)}x.drawImage(im,0,0,c.width,c.height);c.toBlob(b=>b?ok(b):no(new Error('img')),type,.85)};im.onerror=()=>{URL.revokeObjectURL(u);no(new Error('img'))};im.src=u})}
function readForm(f,o){f.querySelectorAll('[data-k]').forEach(el=>{o[el.dataset.k]=el.type==='checkbox'?el.checked:el.dataset.list?arr(el.value):el.value.trim()});return o}
async function upload(input,logo){const f=input.files[0];if(!f)return null;if(f.size>25e6){say('La imagen pesa más de 25 MB.',1);return null}say('Subiendo imagen…');try{const type=logo&&f.type!=='image/jpeg'?'image/png':'image/jpeg';const b=await shrink(f,logo?800:1600,type);const a=await api('POST','/api/upload',b,type);return a.id}catch(e){say(e.status?errMsg(e):'No se pudo leer la imagen. Probá con un JPG o PNG.',1);return null}}

/* ---------- importación ---------- */
const norm=v=>String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const COLS={'nombre':'name','barrio':'barrio','barrio / zona':'barrio','direccion':'address','tipo de comida':'tipos','tipo':'tipos','estilo de resto':'estilos','estilo':'estilos','distinciones':'distinciones','instagram':'instagram','web':'web','telefono':'phone','google maps':'maps','maps':'maps','descripcion':'description','visible':'visible'};
function parseTable(txt){
  txt=String(txt||'').replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n');const first=txt.split('\n')[0]||'';
  const d=first.includes('\t')?'\t':(first.split(';').length>first.split(',').length?';':',');
  const rows=[];let row=[],cell='',q=false;
  for(let i=0;i<txt.length;i++){const c=txt[i];
    if(q){if(c==='"'){if(txt[i+1]==='"'){cell+='"';i++}else q=false}else cell+=c}
    else if(c==='"'&&cell==='')q=true;else if(c===d){row.push(cell);cell=''}else if(c==='\n'){row.push(cell);rows.push(row);row=[];cell=''}else cell+=c}
  row.push(cell);rows.push(row);return rows.filter(r=>r.some(x=>x.trim()));
}
function buildImport(){
  const t=parseTable(impText);impRows=[];if(t.length<2)return;
  const map=t[0].map(h=>COLS[norm(h)]);if(!map.includes('name'))return;
  const byName=new Map(rests.map(r=>[norm(r.name),r]));const seen=new Set();
  for(const line of t.slice(1)){const o={};map.forEach((k,i)=>{if(k)o[k]=String(line[i]??'').trim()});
    const key=norm(o.name);o._st=!o.name||!o.barrio||seen.has(key)?'skip':byName.has(key)?'upd':'new';if(o._st==='upd')o._id=byName.get(key).id;seen.add(key);impRows.push(o)}
}
async function runImport(){
  const rows=impRows.filter(r=>r._st!=='skip').map(r=>{const o={...r};delete o._st;delete o._id;return o});
  say(`Importando ${rows.length} restaurantes…`);const res=await api('POST','/api/import',{rows});await reload();return res.count;
}

/* ---------- router ---------- */
function route(){const h=location.hash.slice(1);if(h==='admin')return['admin'];if(h.startsWith('r-')){const r=rests.find(x=>rid(x.id)===h);if(r)return['detail',r]}return['search']}
function render(keep){
  const [m,r]=route(),app=$('#app'),y=scrollY;mode=m+(r?r.id:'');
  if(m==='admin')app.innerHTML=adminView();
  else if(m==='detail')app.innerHTML=detail(r);
  else{app.innerHTML=search();paintGrid()}
  if(keep)scrollTo(0,y);
}
addEventListener('hashchange',()=>{const [m,r]=route();if(m+(r?r.id:'')!==mode){openF=null;offcanvas();render();scrollTo(0,0)}});
document.addEventListener('click',async e=>{
  const t=e.target.closest('button,a,[data-close]');if(!t)return;
  if(t.dataset.close){openF=null;offcanvas();return}
  if(t.dataset.category!==undefined){sel.tipos.clear();if(t.dataset.category)sel.tipos.add(t.dataset.category);render(1);return}
  if(t.dataset.f){openF=t.dataset.f;offcanvas();return}
  if(t.dataset.bar!==undefined){FILTERS.forEach(([k])=>sel[k].clear());q='';if(t.dataset.bar)sel.barrio.add(t.dataset.bar);return}
  if(t.id==='fclr'){sel[openF].clear();render(1);offcanvas();return}
  if(t.id==='clr'){FILTERS.forEach(([k])=>sel[k].clear());q='';render(1);return}
  if(t.id==='share'){const sp=t.querySelector('span');try{await navigator.clipboard.writeText(location.href.split('#')[0]);sp.textContent='Enlace copiado'}catch{sp.textContent='No se pudo copiar'}setTimeout(()=>{sp.textContent='Compartir'},2000);return}
  if(t.id==='logout'){try{await api('POST','/api/logout')}catch{}isAdmin=false;$('#adminBtn').hidden=true;say('');render();return}
  if(t.id==='adminBtn'){location.hash=location.hash==='#admin'?'':'admin';return}
  if(t.dataset.tab){tab=t.dataset.tab;editing=null;draft=null;cfgDirty=false;render();return}
  if(t.id==='impClear'){impText='';impRows=[];render(1);return}
  if(t.id==='impGo'&&isAdmin&&!busy){busy=true;render(1);try{const n=await runImport();impText='';impRows=[];tab='rest';say(`Listo: ${n} restaurantes importados.`)}catch(err){say(errMsg(err)+' Se importaron los anteriores a ese.',1)}finally{busy=false;render(1)}return}
  if(t.id==='rNew'){editing='new';draft={name:'',barrio:'',address:'',tipos:[],estilos:[],distinciones:[],visible:true,photoId:''};render(1);return}
  if(t.id==='rCancel'){editing=null;draft=null;render(1);return}
  if(t.id==='rPhotoRm'){readForm($('#rForm'),draft);draft.photoId='';render(1);return}
  if(t.id==='logoRm'){readForm($('#cfgForm'),cfg);cfg.logoId='';cfgDirty=true;say('Logo quitado. Guardá para confirmar.');render(1);return}
  const act=t.dataset.act,id=t.dataset.id;if(!act||!isAdmin)return;
  const r=rests.find(x=>x.id===id);
  if(act==='edit'){editing=id;draft={...r};delAsk=null;render(1);return}
  if(act==='del'){delAsk=id;render(1);return}
  if(act==='delno'){delAsk=null;render(1);return}
  try{
    if(act==='delok'){await api('DELETE','/api/restaurants/'+encodeURIComponent(id));delAsk=null;say('Restaurante eliminado.')}
    if(act==='vis')await api('PATCH','/api/restaurants/'+encodeURIComponent(id),{visible:r.visible===false});
    if(act==='up'||act==='down'){const s=[...rests].sort((a,b)=>(a.order??0)-(b.order??0));const i=s.findIndex(x=>x.id===id),j=act==='up'?i-1:i+1;if(!s[j])return;
      [s[i],s[j]]=[s[j],s[i]];await api('POST','/api/order',{ids:s.map(x=>x.id)})}
    await reload();
  }catch(err){say(errMsg(err),1)}
  render(1);
});
document.addEventListener('change',async e=>{const c=e.target;if(c.id==='impFile'&&c.files[0]){impText=await c.files[0].text();buildImport();render(1);return}if(c.dataset.v!==undefined&&openF){c.checked?sel[openF].add(c.dataset.v):sel[openF].delete(c.dataset.v);render(1);offcanvas()}});
let impT;document.addEventListener('input',e=>{if(e.target.id==='impText'){impText=e.target.value;clearTimeout(impT);impT=setTimeout(()=>{buildImport();const st=e.target.selectionStart;render(1);const ta=$('#impText');if(ta){ta.focus();ta.setSelectionRange(st,st)}},400)}if(e.target.id==='q'){q=e.target.value;paintGrid()}if(e.target.closest('#cfgForm'))cfgDirty=true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&openF){openF=null;offcanvas()}});
document.addEventListener('submit',async e=>{
  e.preventDefault();if(busy)return;
  if(e.target.id==='loginForm'){busy=true;say('Entrando…');try{await api('POST','/api/login',{password:$('#pw').value});await reload();say('')}catch(err){say(err.status===429?'Demasiados intentos. Esperá unos minutos.':'Contraseña incorrecta.',1)}finally{busy=false;render()}return}
  if(!isAdmin)return;busy=true;
  try{
    if(e.target.id==='cfgForm'){readForm(e.target,cfg);const f=$('#logoFile');if(f?.files[0]){const id=await upload(f,1);if(id)cfg.logoId=id}
      const body={};['logoId',...CFG_F.map(x=>x[0])].forEach(k=>body[k]=String(cfg[k]??''));await api('PUT','/api/config',body);await reload();cfgDirty=false;say('Textos guardados.')}
    if(e.target.id==='rForm'){readForm(e.target,draft);if(!draft.name){say('Falta el nombre.',1);return}
      const f=$('#rFile');if(f?.files[0]){const pid=await upload(f);if(pid)draft.photoId=pid}
      const body={};['name','barrio','address','instagram','web','phone','maps','description','photoId'].forEach(k=>body[k]=String(draft[k]??''));
      ['tipos','estilos','distinciones'].forEach(k=>body[k]=arr(draft[k]));body.visible=draft.visible!==false;
      if(editing==='new')await api('POST','/api/restaurants',body);else await api('PUT','/api/restaurants/'+encodeURIComponent(editing),body);
      await reload();editing=null;draft=null;say('Restaurante guardado.')}
  }catch(err){say(errMsg(err),1)}finally{busy=false;render(1)}
});
render();

$('#adminBtn').hidden=!isAdmin;
