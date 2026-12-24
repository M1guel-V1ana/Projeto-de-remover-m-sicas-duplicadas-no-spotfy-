"use strict";
const $=s=>document.querySelector(s);
const icons={
home:'<path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
compass:'<circle cx="12" cy="12" r="9.5"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5z"/>',
plus:'<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M12 8v8M8 12h8"/>',
music:'<path d="M9 18V5l12-2v13M9 9l12-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="18" cy="16" rx="3" ry="2.5"/>',
search:'<circle cx="10.8" cy="10.8" r="7.5"/><path d="m16 16 5 5"/>',
'chevron-down':'<path d="m6 9 6 6 6-6"/>',
'chevron-right':'<path d="m9 5 7 7-7 7"/>',
users:'<circle cx="9" cy="7" r="3.5"/><path d="M16 20H2v-2a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5zM16 4a3.5 3.5 0 0 1 0 7m2 3a5 5 0 0 1 4 5v1h-3"/>',
sliders:'<path d="M3 5h9m4 0h5M3 12h3m4 0h11M3 19h13m4 0h1"/><circle cx="14" cy="5" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="18" cy="19" r="2"/>',
shuffle:'<path d="M3 6h3c5 0 6 12 11 12h4m-4-4 4 4-4 4M3 18h3c5 0 6-12 11-12h4m-4-4 4 4-4 4"/>',
close:'<path d="m6 6 12 12M18 6 6 18"/>',
menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
check:'<path d="m5 12 4 4L19 6"/>',
edit:'<path d="m14 5 5 5M4 20l5-1L21 7l-5-5L4 14z"/>',
trash:'<path d="M3 6h18m-15 0 1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7"/>',
'arrow-left':'<path d="M20 12H4m7-7-7 7 7 7"/>'
};
const icon=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(icons[n]||icons.music)+'</svg>';
function applyIcons(root=document){root.querySelectorAll('[data-icon]').forEach(el=>{const old=el.querySelector(':scope > svg');if(old)old.remove();el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon));});}
const safe=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
Object.assign(icons,{
  smart:'<path d="m4 20 12-12 2 2L6 22zM6 2v6M3 5h6m10-3v4m-2-2h4m-3 11v6m-3-3h6"/>',
  copies:'<rect x="8" y="8" width="13" height="13" rx="3"/><path d="M4 16q-1 0-1-2V5q0-2 2-2h9q2 0 2 2"/>',
  spotify:'<circle cx="12" cy="12" r="11" fill="#1ed760" stroke="none"/><path d="M5 9q7-2.8 14 .7M6 12.5q6-2.2 12 .6M7 16q5-1.7 10 .5" stroke="#101316"/>',
  up:'<path d="m6 14 6-6 6 6"/>', down:'<path d="m6 10 6 6 6-6"/>'
});
const nav=[['inicio','home','Início'],['explorar','compass','Explorar'],['manual','sliders','Mix Manual'],['inteligente','smart','Mix Inteligente'],['duplicatas','copies','Limpar Duplicatas'],['playlists','music','Minhas Playlists']];
const api=MixAPI, demo=api.demo, releases=['Álbum','EP','Single'];
const blank=()=>({choices:[],prompt:'',mood:'Qualquer clima',preference:'Sem preferência',count:15,filter:''});
let data,tracks,route,query='',genre='Todos',forms={manual:blank(),inteligente:blank()},draft,source,scan,chosen='',busy=false,error='',ready=false,timer;
const artist=id=>data.artists.find(a=>a.id===id);
const track=id=>tracks.find(t=>t.id===id);
const findMix=id=>[...data.playlists,...data.featured].find(m=>m.id===id);
const art=n=>'reference-art art-'+(Number.isInteger(n)&&n>=0&&n<5?n:0);
const btn=(label,act,i='',id='',cls='secondary',disabled=false)=>`<button type="button" class="${cls}" data-act="${act}" data-id="${safe(id)}" aria-label="${safe(label)}" title="${safe(label)}" ${disabled?'disabled':''}>${i?icon(i):''}${cls.includes('icon-btn')?'':safe(label)}</button>`;
const title=(name,sub='')=>`<div class="heading"><h1>${safe(name)}</h1><p>${safe(sub)}</p></div>`;
const options=(items,current)=>items.map(x=>`<option ${x===current?'selected':''}>${safe(x)}</option>`).join('');
const count=n=>n+' '+(n===1?'faixa':'faixas');
const names=m=>[...new Set(m.tracks.map(id=>track(id)?.artist).filter(Boolean))].join(', ');
const cards=items=>`<div class="card-grid">${items.map(m=>`<button class="mix-card" data-act="open" data-id="${safe(m.id)}"><div class="card-art ${art(m.art)}"></div><div class="card-info"><h3>${safe(m.title)}</h3><p>${safe(names(m))}</p>${icon('chevron-right')}</div></button>`).join('')}</div>`;
const section=(name,body,link='')=>`<section class="mix-section"><div class="section-head"><h2>${safe(name)}</h2>${link?`<a class="text-btn" href="#${link}">Ver todos</a>`:''}</div>${body}</section>`;
function home(){
  return `<div class="hero"><div class="hero-photo reference-art"></div><div class="hero-copy"><h1>Crie sua playlist<br>com <span>vários artistas</span></h1><p>Escolha cada faixa ou descreva<br>o mix que você quer criar.</p><div class="actions">${btn('Mix Manual','manual','sliders','','primary')}${btn('Mix Inteligente','inteligente','smart')}</div></div></div>
  <section><div class="section-head"><h2>Como funciona?</h2></div><div class="steps">${[['users','Escolha os artistas','Combine artistas, álbuns, EPs e singles.'],['sliders','Ajuste seu mix','Defina quantidades e revise a ordem das faixas.'],['music','Salve a playlist',demo?'Guarde a prévia neste navegador.':'Envie sua seleção para o Spotify.']].map(([i,h,p],n)=>`<div class="step"><div class="step-icon">${icon(i)}</div><div class="step-copy"><strong>${n+1}. ${h}</strong><p>${p}</p></div>${n<2?'<span class="step-chevron">'+icon('chevron-right')+'</span>':''}</div>`).join('')}</div></section>
  ${section('Mixes em alta',cards(data.featured.slice(0,5)),'explorar')}
  ${section('Minhas Playlists',library(),'playlists')}`;
}
function library(){return data.playlists.length?cards(data.playlists):'<p class="panel">Suas playlists salvas aparecerão aqui.</p>'}
function explore(){
  const q=norm(query),match=s=>norm(s).includes(q);
  const genres=['Todos',...new Set(data.artists.map(a=>a.genre))];
  const matches=a=>q||genre==='Todos'||a.genre===genre;
  const mixes=(q?[...data.playlists,...data.featured]:data.featured).filter(m=>match(m.title+' '+names(m))&&m.tracks.some(id=>matches(artist(track(id).artistId))));
  const people=data.artists.filter(a=>matches(a)&&match(a.name+' '+a.genre));
  const songs=q?tracks.filter(t=>match(t.title+' '+t.artist)):[];
  return title(q?'Resultados para “'+query+'”':'Explorar','Abra uma playlist para editar uma cópia ou escolha um artista para o Mix Manual.')+
    (q?'':'<div class="actions">'+genres.map(g=>btn(g,'genre','',g,g===genre?'primary':'secondary')).join('')+'</div>')+
    (mixes.length?section('Playlists',cards(mixes)):'')+
    (people.length?section('Artistas','<div class="actions">'+people.map(a=>btn(a.name,'artist','plus',a.id)).join('')+'</div>'):'')+
    (songs.length?section('Faixas','<div class="actions">'+songs.map(t=>btn(t.title+' · '+t.artist,'song','plus',t.id)).join('')+'</div>'):'')+
    (!mixes.length&&!people.length&&!songs.length?'<p class="panel">Nenhum resultado encontrado. Tente outro nome.</p>':'');
}
function pick(a){return {id:a.id,count:3,releases:[...releases],trackIds:[]}}
function artistList(f){
  return data.artists.filter(a=>norm(a.name+' '+a.genre).includes(norm(f.filter))).map(a=>{
    const active=f.choices.some(c=>c.id===a.id);
    return `<button type="button" class="chip ${active?'selected':''}" aria-pressed="${active}" data-act="choose" data-id="${safe(a.id)}">${icon(active?'check':'plus')}${safe(a.name)}</button>`;
  }).join('')||'<p>Nenhum artista encontrado.</p>';
}
function chooser(c){
  const a=artist(c.id), id=safe(c.id);
  return `<div class="choice"><div class="row"><strong>${safe(a.name)}</strong><label>Faixas <input type="number" min="1" max="100" value="${c.count}" required data-number="${id}"></label>${btn('Remover '+a.name,'choose','close',a.id,'icon-btn')}</div>
  <details ${c.expanded?'open':''} data-choice="${id}"><summary>Filtrar lançamentos e faixas ${c.trackIds.length?'('+c.trackIds.length+')':''}</summary>
  <div class="actions">${releases.map((r,i)=>`<label><input type="checkbox" data-release="${id}" value="${r}" ${c.releases.includes(r)?'checked':''}> ${['Álbuns','EPs','Singles'][i]}</label>`).join('')}</div>
  <p>Se marcar faixas específicas, apenas elas entrarão na seleção.</p>
  ${[...new Set(a.tracks.filter(t=>c.releases.includes(t.release)).map(t=>t.collection))].map(name=>{
    const group=a.tracks.filter(t=>c.releases.includes(t.release)&&t.collection===name);
    return `<div class="release"><b>${safe(name)}</b>${group.map(t=>`<label><input type="checkbox" data-track="${id}" value="${safe(t.id)}" ${c.trackIds.includes(t.id)?'checked':''}> ${safe(t.title)}</label>`).join('')}</div>`;
  }).join('')}</details></div>`;
}
function editor(){
  const f=forms[route], intelligent=route==='inteligente';
  return title(intelligent?'Mix Inteligente':'Mix Manual',intelligent?'Descreva sua ideia e ajuste as preferências.':'Defina quantas músicas cada artista terá na playlist.')+
  `<form id="builder" class="builder"><div class="panel">
  ${intelligent?`<label>Como você imagina sua playlist?<textarea required maxlength="1200" id="prompt" placeholder="Quero um mix de rap e R&B para viajar à noite, com Matuê e SZA.">${safe(f.prompt)}</textarea></label>
  ${demo?'<p class="hint">Demonstração sem IA. A amostra usa os artistas e a quantidade. O texto e as preferências ficam reservados para a API.</p>':''}`:''}
  <h2>${intelligent?'Artistas opcionais':'Escolha os artistas'}</h2>
  <input id="filter" aria-label="Buscar artista" placeholder="Buscar artista ou gênero" value="${safe(f.filter)}">
  <div id="artists" class="actions">${artistList(f)}</div></div>
  <div class="panel"><h2>${intelligent?'Preferências':'Seu mix'}</h2>
  ${intelligent?`<label>Clima<select id="mood">${options(['Qualquer clima','Animado','Relaxante','Romântico','Intenso'],f.mood)}</select></label>
  <label>Seleção<select id="preference">${options(['Sem preferência','Sucessos','Descobertas','Lançamentos'],f.preference)}</select></label>
  <label>Quantidade de músicas <input id="quantity" type="number" required min="1" max="100" value="${f.count}"></label>`:
  f.choices.map(chooser).join('')||'<p>Selecione um artista para ajustar a quantidade e as faixas.</p>'}
  <p id="total">${total(f)}</p><button class="primary" type="submit">${icon('music')}Gerar prévia</button></div></form>`;
}
function total(f){return f.choices.length+(f.choices.length===1?' artista · ':' artistas · ')+count(route==='manual'?f.choices.reduce((s,c)=>s+c.count,0):f.count)}
function generate(input){
  run('Montando sua combinação…',async()=>{
    const result=await api.generate(input);
    if(!Array.isArray(result.tracks)||result.tracks.some(id=>!track(id)))throw Error('A API retornou faixas desconhecidas.');
    if(!result.tracks.length)throw Error('Quantidade insuficiente. Amplie a seleção ou reduza a quantidade.');
    draft={id:draft?.id,title:draft?.title||'Meu mix',art:draft?.art??0,tracks:result.tracks,shortages:result.shortages||[],input};
    if(result.tracks.length<input.count&&!draft.shortages.length) draft.shortages.push(count(result.tracks)+' disponíveis de '+input.count+' solicitadas.');
    source=route==='preview'?source:route;
    go('preview');
  });
}
function validLink(url){return !demo&&/^https:\/\/open\.spotify\.com\/playlist\/[a-zA-Z0-9]+$/.test(url)}
function preview(){
  const m=draft, url=m.spotifyUrl, own=!!m.id;
  return `${btn(source==='manual'||source==='inteligente'?'Ajustar seleção':'Voltar','back','arrow-left','','text-btn')}
  <div class="heading"><h1>Prévia da playlist</h1></div>
  ${m.shortages?.length?`<div class="warning" role="alert"><strong>Quantidade insuficiente de músicas</strong><p>${safe(m.shortages.join(' '))} Ajuste a seleção ou salve a lista parcial.</p></div>`:''}
  <div class="panel"><div class="summary"><div class="cover ${art(m.art)}"></div><div><label>Nome da playlist<input id="name" maxlength="90" value="${safe(m.title)}"></label><p>${count(m.tracks.length)} · ${safe(names(m))}</p></div></div>
  <div class="actions">${btn(own?'Salvar alterações':demo?'Salvar neste navegador':'Salvar em Minhas Playlists','save','check','','primary',!m.tracks.length)}
  ${btn('Gerar nova combinação','again','shuffle')}
  ${btn('Salvar no Spotify','publish','spotify','','secondary',demo||!data.connected||!m.tracks.length)}
  ${validLink(url)?`<a target="_blank" rel="noopener noreferrer" class="secondary" href="${safe(url)}">Abrir no Spotify</a>`:btn('Abrir no Spotify','external','','','secondary',true)}
  ${own?btn('Excluir playlist','delete','trash','','secondary danger'):''}</div>
  <p>${demo?'Modo demonstrativo. O Spotify está desativado.':!data.connected?'Conecte sua conta para salvar no Spotify.':!url?'O link ficará disponível após salvar no Spotify.':''}</p></div>
  <section class="panel"><div class="row"><h2>Faixas</h2>${btn('Adicionar faixa','add','plus')}</div>
  ${m.tracks.map((id,i)=>{const t=track(id);return `<div class="row song"><span>${i+1}</span><div><strong>${safe(t.title)}</strong><p>${safe(t.artist)}</p></div>
  ${btn('Subir faixa','up','up',i,'icon-btn',i===0)}${btn('Descer faixa','down','down',i,'icon-btn',i===m.tracks.length-1)}${btn('Remover faixa','drop','trash',i,'icon-btn')}</div>`}).join('')||'<p>Adicione uma faixa para salvar.</p>'}</section>`;
}
function cleanPage(){
  const list=data.playlists;
  if(!list.some(m=>m.id===chosen))chosen=list[0]?.id;
  const m=findMix(chosen);
  return title('Limpar Duplicatas','A primeira ocorrência de cada faixa será mantida. Revise as repetições antes de remover.')+
  (list.length?`<div class="panel"><label>Escolha uma playlist<select id="target">${list.map(p=>`<option value="${safe(p.id)}" ${p.id===chosen?'selected':''}>${safe(p.title)} · ${count(p.tracks.length)}</option>`).join('')}</select></label>
  ${btn('Analisar playlist','scan','copies','','primary')}</div>
  ${scan?`<section class="panel"><h2>${scan.length?scan.length+' repetições encontradas':'Nenhuma faixa duplicada'}</h2>
  ${scan.map(i=>{const t=track(m.tracks[i]);return `<label class="row song"><input type="checkbox" name="duplicate" value="${i}" checked><div>${safe(t.title)} · ${safe(t.artist)}<p>Posição ${i+1} · Original na posição ${m.tracks.indexOf(t.id)+1}</p></div></label>`}).join('')}
  ${scan.length?btn('Remover selecionadas','clean','trash','','primary'):''}</section>`:''}`:'<div class="panel">Salve uma playlist para procurar repetições.</div>');
}
function header(){
  $('#navigation').innerHTML=nav.map(([key,i,name])=>`<a href="#${key}" class="nav-item ${(route==='preview'?source:route)===key?'active':''}">${icon(i)}${name}</a>`).join('');
  $('#spotify').innerHTML=icon('spotify')+(data?.connected?'Spotify conectado':'Conectar Spotify');
  $('#mode').innerHTML=demo?'<strong>Modo demonstrativo</strong><p>Dados de exemplo salvos neste navegador. Spotify desconectado.</p>':'<strong>MixFy</strong><p>Gerencie suas playlists.</p>';
}
function render(){
  header();
  const pages={inicio:home,explorar:explore,manual:editor,inteligente:editor,duplicatas:cleanPage,playlists:()=>title('Minhas Playlists',demo?'Listas salvas neste navegador, incluindo uma amostra com repetições.':'Suas playlists no MixFy.')+library(),preview};
  $('#content').innerHTML=(demo?'<div class="demo">Modo demonstrativo · Spotify indisponível</div>':'')+
  (error?`<div class="warning" role="alert">${safe(error)} ${!ready?btn('Tentar novamente','retry'):''}</div>`:'')+
  (ready?(query?explore():pages[route]()):'');
  $('#search').disabled=!ready;
  $('.clear-search').hidden=!query;
}
function go(key){
  if(!nav.some(n=>n[0]===key)&&!(key==='preview'&&draft)) key='inicio';
  if(key!=='preview')draft=null;
  if(key!=='duplicatas')scan=null;
  route=key;error=query=$('#search').value='';
  $('#sidebar').classList.remove('open');closeDialog();
  if(location.hash!=='#'+key)history.pushState(null,'','#'+key);
  render();window.scrollTo(0,0);
}
function notify(msg){
  clearTimeout(timer);$('#toast').textContent=msg;$('#toast').hidden=false;
  timer=setTimeout(()=>$('#toast').hidden=true,3400);
}
function dialog(name,body){
  $('#modal').innerHTML=btn('Fechar','dismiss','close','','icon-btn close')+'<h2 id="dialog-title">'+safe(name)+'</h2>'+body;
  $('#modal').hidden=$('#overlay').hidden=false;$('.app').inert=true;
  $('#modal button').focus();
}
function closeDialog(){
  $('#modal').hidden=$('#overlay').hidden=true;$('.app').inert=busy;
}
async function run(msg,task){
  if(busy)return;
  busy=true;closeDialog();error='';clearTimeout(timer);
  $('#toast').textContent=msg;$('#toast').hidden=false;$('#toast').classList.add('loading');
  try{const feedback=await task();render();$('#toast').hidden=true;if(feedback)notify(feedback)}
  catch(e){error=e.message||'Erro inesperado. Tente novamente.';$('#toast').hidden=true;render();window.scrollTo(0,0)}
  finally{busy=false;$('.app').inert=false;$('#toast').classList.remove('loading')}
}
function start(){
  run('Carregando playlists…',async()=>{
    const result=await api.start();
    const all=result.artists.flatMap(a=>a.tracks);
    if(![...result.playlists,...result.featured].every(m=>m.tracks.every(id=>all.some(t=>t.id===id))))throw Error('O catálogo recebido está incompleto.');
    data=result;tracks=all;ready=true;go(location.hash.slice(1)||'inicio');
  });
}
function addList(q=''){
  return tracks.filter(t=>norm(t.title+' '+t.artist).includes(norm(q))).map(t=>btn(t.title+' · '+t.artist,'append','plus',t.id,'secondary',draft.tracks.includes(t.id))).join('')||'<p>Faixa não encontrada.</p>';
}
function payload(){
  const {title,tracks:ids,art,id}=draft;
  if(!title.trim()||!ids.length)throw Error('Informe o nome e ao menos uma faixa.');
  return {id,title:title.trim(),tracks:ids,art,artists:[...new Set(ids.map(x=>track(x).artistId))]};
}
function change(){
  delete draft.spotifyUrl;render();
}
function toggle(list,value){return list.includes(value)?list.filter(x=>x!==value):[...list,value]}
document.addEventListener('submit',e=>{
  e.preventDefault();
  const f=forms[route], manual=route==='manual';
  if(manual&&!f.choices.length)return notify('Escolha pelo menos um artista.');
  if(manual&&f.choices.some(c=>!c.releases.length||!Number.isInteger(c.count)||c.count<1||c.count>100))return notify('Verifique os tipos de lançamento e a quantidade de cada artista.');
  if(!manual&&!f.prompt.trim())return notify('Descreva a playlist que deseja criar.');
  generate(manual?{type:'manual',count:f.choices.reduce((s,c)=>s+c.count,0),artists:f.choices.map(({id,count,releases,trackIds})=>({id,count,releases,trackIds}))}:
  {type:'smart',prompt:f.prompt.trim(),mood:f.mood,preference:f.preference,count:f.count,artists:f.choices.map(({id})=>({id}))});
});
document.addEventListener('input',e=>{
  const el=e.target,f=forms[route],v=el.value;
  if(el.id==='search'){query=v.trim();render()}
  if(el.id==='filter'){f.filter=v;$('#artists').innerHTML=artistList(f)}
  if(el.id==='lookup')$('#add-list').innerHTML=addList(v);
  if(el.id==='name'){draft.title=v;delete draft.spotifyUrl;const link=document.querySelector('a[target="_blank"]');if(link)link.outerHTML=btn('Abrir no Spotify','external','','','secondary',true)}
  if(['prompt','mood','preference'].includes(el.id))f[el.id]=v;
  if(el.dataset.number||el.id==='quantity'){
    if(el.dataset.number) f.choices.find(c=>c.id===el.dataset.number).count=Number(v);
    else f.count=Number(v);
    $('#total').textContent=total(f);
  }
});
document.addEventListener('change',e=>{
  const el=e.target,{release,track:tid}=el.dataset;
  if(el.id==='target'){chosen=el.value;scan=null;render()}
  if(release||tid){
    const c=forms.manual.choices.find(x=>x.id===(release||tid));c.expanded=true;
    if(release){c.releases=toggle(c.releases,el.value);c.trackIds=c.trackIds.filter(x=>c.releases.includes(track(x).release))}
    else c.trackIds=toggle(c.trackIds,el.value);
    render();
  }
});
document.addEventListener('toggle',e=>{
  if(e.target.dataset?.choice){const c=forms.manual.choices.find(x=>x.id===e.target.dataset.choice);if(c&&e.target.isConnected)c.expanded=e.target.open}
},true);
document.addEventListener('click',e=>{
  const link=e.target.closest('a[href^="#"]');
  if(link){e.preventDefault();go(link.hash.slice(1));return}
  const b=e.target.closest('button');if(!b||busy)return;
  const a=b.dataset.act||b.dataset.action,id=b.dataset.id,i=Number(id);
  if(a==='menu'){$('#sidebar').classList.toggle('open');$('#overlay').hidden=!$('#sidebar').classList.contains('open')}
  if(a==='dismiss')closeDialog();
  if(a==='retry')start();
  if(a==='clear-search'){query=$('#search').value='';render()}
  if(a==='connect'){
    if(demo)dialog('Conectar Spotify','<p>O modo demonstrativo não acessa sua conta. A conexão estará disponível quando o servidor estiver configurado para autorizar o acesso pelo Spotify.</p>'+btn('Entendi','dismiss','','','primary'));
    else if(data.connected)dialog('Spotify conectado','<p>A sessão foi confirmada pelo servidor.</p>');
    else api.connect();
  }
  if(a==='manual'||a==='inteligente')go(a);
  if(a==='genre'){genre=id;render()}
  if(a==='artist'||a==='song'){
    const t=a==='song'?track(id):null;
    const aid=t?t.artistId:id,f=forms.manual;
    let c=f.choices.find(x=>x.id===aid);
    if(!c){c=pick(artist(aid));f.choices.push(c)}
    if(t){c.trackIds=[...new Set([...c.trackIds,id])];c.count=c.trackIds.length;c.expanded=true;c.releases=[...releases]}
    f.filter='';go('manual');
  }
  if(a==='choose'){
    const f=forms[route];
    f.choices=f.choices.some(c=>c.id===id)?f.choices.filter(c=>c.id!==id):[...f.choices,pick(artist(id))];render();
  }
  if(a==='open'){
    const m=findMix(id);source=query?'explorar':route==='preview'?'playlists':route;
    draft={...m,tracks:[...m.tracks]};
    if(!data.playlists.includes(m))delete draft.id;
    go('preview');
  }
  if(a==='back')go(source);
  if(a==='add'){dialog('Adicionar faixa','<input id="lookup" placeholder="Buscar música ou artista" aria-label="Buscar música ou artista"><div id="add-list">'+addList()+'</div>');$('#lookup').focus()}
  if(a==='append'){draft.tracks.push(id);closeDialog();change()}
  if(a==='drop'){draft.tracks.splice(i,1);change()}
  if(a==='up'||a==='down'){
    const j=i+(a==='down'?1:-1),list=draft.tracks;
    [list[i],list[j]]=[list[j],list[i]];change();
  }
  if(a==='again'){
    if(draft.input)generate(draft.input);
    else{
      const ids=draft.tracks.map(id=>track(id).artistId);
      if(!ids.length)return notify('Adicione uma faixa para gerar uma combinação.');
      generate({type:'manual',count:ids.length,artists:[...new Set(ids)].map(id=>({...pick(artist(id)),count:ids.filter(x=>x===id).length}))});
    }
  }
  if(a==='save')run('Salvando playlist…',async()=>{
    const m=await api.save(payload());
    if(!m.id||!Array.isArray(m.tracks))throw Error('O servidor não confirmou o salvamento.');
    data.playlists=[m,...data.playlists.filter(x=>x.id!==m.id)];
    draft={...draft,...m,tracks:[...m.tracks]};return demo?'Playlist salva neste navegador.':'Playlist salva no MixFy.';
  });
  if(a==='publish')run('Enviando ao Spotify…',async()=>{
    const result=await api.publish(payload());
    if(!validLink(result.spotifyUrl))throw Error('O servidor não confirmou o link da playlist.');
    draft.spotifyUrl=result.spotifyUrl;return 'Playlist salva no Spotify.';
  });
  if(a==='delete')dialog('Excluir playlist?',`<p>Excluir “${safe(draft.title)}” de Minhas Playlists? Essa ação não altera o Spotify.</p><div class="actions">${btn('Cancelar','dismiss')}${btn('Excluir','confirmDelete','trash','','primary')}</div>`);
  if(a==='confirmDelete')run('Excluindo…',async()=>{
    const r=await api.remove(draft.id);if(!r.deleted)throw Error('Exclusão não confirmada.');
    data.playlists=data.playlists.filter(x=>x.id!==draft.id);go('playlists');return 'Playlist excluída.';
  });
  if(a==='scan')run('Procurando duplicatas…',async()=>{
    const m=findMix(chosen),r=await api.scan(m);
    if(!Array.isArray(r.positions)||r.positions.some(n=>!Number.isInteger(n)||n<1||n>=m.tracks.length||m.tracks.indexOf(m.tracks[n])===n))throw Error('Resultado de análise inválido.');
    scan=[...new Set(r.positions)];
  });
  if(a==='clean'){
    const selected=[...document.querySelectorAll('[name=duplicate]:checked')].map(x=>Number(x.value));
    if(!selected.length)return notify('Marque as repetições que deseja remover.');
    dialog('Confirmar limpeza',`<p>Remover ${count(selected.length)} de “${safe(findMix(chosen).title)}”? As primeiras ocorrências serão mantidas. A limpeza afeta apenas a lista do MixFy.</p><div class="actions">${btn('Cancelar','dismiss')}${btn('Confirmar remoção','confirmClean','check',selected.join(','),'primary')}</div>`);
  }
  if(a==='confirmClean')run('Removendo repetições…',async()=>{
    const positions=id.split(',').map(Number), m=await api.clean(findMix(chosen),positions);
    if(m.id!==chosen||!Array.isArray(m.tracks))throw Error('A limpeza não foi confirmada.');
    data.playlists=data.playlists.map(p=>p.id===chosen?m:p);
    scan=m.tracks.flatMap((x,n)=>m.tracks.indexOf(x)===n?[]:[n]);
    return 'Limpeza concluída. Repetições removidas: '+positions.length+'.';
  });
});
function dismiss(){$('#sidebar').classList.remove('open');closeDialog()}
$('#overlay').onclick=dismiss;
document.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()});
window.onpopstate=()=>{if(!busy)go(location.hash.slice(1))};
applyIcons();header();start();
