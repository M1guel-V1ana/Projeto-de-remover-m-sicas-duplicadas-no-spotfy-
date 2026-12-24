"use strict";
// Configuração pública. O servidor gerencia OAuth e a sessão.
const MixAPI = (() => {
  const demo = document.querySelector('meta[name="mixfy-mode"]')?.content !== 'api';
  const base = '/api/v1';
  const key = 'mixfy:v2:playlists';
  async function request(path, body) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(base + path, {
        signal: controller.signal, credentials:'same-origin',
        method: body ? 'POST' : 'GET',
        headers:body ? {'Content-Type':'application/json'} : {},
        body:body ? JSON.stringify(body) : undefined
      });
      const data = await response.json().catch(()=>null);
      if(!response.ok || !data) throw new Error(data?.message || 'O servidor não conseguiu concluir a solicitação.');
      return data;
    } catch (err) {
      if(err.name==='AbortError'||err instanceof TypeError) throw new Error('Não foi possível acessar a API. Verifique a conexão e tente novamente.');
      throw err;
    } finally { clearTimeout(timeout); }
  }
  const wait = () => new Promise(done=>setTimeout(done,390));
  function onlyAPI() {
    if(demo) throw new Error('Spotify indisponível no modo demonstrativo.');
  }
const artists=[
 ['Matuê','Trap','Máquina do Tempo','Quer Voar','Anos Luz'],['Teto','Trap','M4','Fim de Semana no Rio','Mustang Preto'],['Veigh','Trap','Novo Balanço','Engana Dizendo Que Ama','Vida Chique'],['WIU','Trap','Coração de Gelo','Felina','Horas Iguais'],['SZA','R&B','Good Days','Snooze','Kill Bill'],['Travis Scott','Trap','SICKO MODE','goosebumps','HIGHEST IN THE ROOM'],['Drake','Hip Hop','God’s Plan','One Dance','Passionfruit'],['L7NNON','Rap','Desenrola Bate Joga de Ladin','Perdição','Freio da Blazer'],['KayBlack','Trap','Preferida','Melhor Só','Vestido da Fendi'],['Djavan','MPB','Oceano','Flor de Lis','Se...'],['Tame Impala','Indie','The Less I Know the Better','Borderline','Let It Happen'],['JID','Rap','Surround Sound','Dance Now','151 Rum'],['Lagum','Pop','Deixa','Oi','Bem Melhor'],['IZA','Pop','Dona de Mim','Pesadão','Brisa'],['Charlie Brown Jr.','Rock','Só os Loucos Sabem','Dias de Luta, Dias de Glória','Céu Azul'],['Baco Exu do Blues','Rap','Te Amo Disgraça','Flamingos','20 Ligações'],['Rihanna','R&B','Stay','Diamonds','Umbrella'],['The Weeknd','R&B','Blinding Lights','Save Your Tears','Starboy']
].map((r,i)=>({id:'a'+i,name:r[0],genre:r[1],tracks:r.slice(2).map((t,j)=>({id:'t'+i+'-'+j,title:t,artist:r[0],art:i%5}))}));
for(const a of artists){
  const names=["Horizonte","Sul","Amanhecer","Maré","Azul","Vento"];
  names.forEach((name,i)=>a.tracks.push({id:a.id+"-s"+i,title:name+" · "+a.name,artist:a.name}));
  a.tracks.forEach((t,i)=>Object.assign(t,{artistId:a.id,release:["Álbum","EP","Single"][Math.floor(i/3)],collection:["Álbum exemplo","EP exemplo",t.title][Math.floor(i/3)]}));
}

const mix=(id,title,art,ids,category)=>({id,title,art,artists:ids.map(i=>'a'+i),category,tracks:ids.flatMap(i=>artists[i].tracks.slice(0,3).map(t=>t.id))});
const featured=[
mix('p0','Trap Brasileiro Mix',0,[0,1,2,3],'Trap'),mix('p1','R&B e Trap Mix',1,[4,5,6],'R&B'),mix('p2','Playlist do Verão',2,[7,8,9],'Verão'),mix('p3','Indie x Trap',3,[10,11,1],'Indie'),mix('p4','Good Vibes Mix',4,[14,12,13],'Pop'),
mix('p5','Noite de Rap',0,[7,15,11],'Rap'),mix('p6','R&B After Hours',1,[4,16,17],'R&B'),mix('p7','MPB & Soul',2,[9,13,12],'MPB'),mix('p8','Flow em Alta',3,[2,8,3],'Trap'),mix('p9','Indie Sessions',4,[10,12,14],'Indie')];
  const example = {...featured[0],id:'sample',title:'Trap da semana',tracks:['t0-0','t1-1','t2-0','t0-0','t1-2','t1-1','t3-1','t0-0']};
  function library(){
    const raw=localStorage.getItem(key);
    if(raw!==null)return JSON.parse(raw);
    const legacy=JSON.parse(localStorage.getItem('mixfy:mixes')||'[]');
    return [example,...legacy.filter(m=>Array.isArray(m.tracks)&&m.id&&m.title)];
  }
  function commit(list){
    try{localStorage.setItem(key,JSON.stringify(list))}
    catch{throw new Error('Não foi possível salvar neste navegador. Verifique o espaço e as permissões de armazenamento.')}
  }
  // A amostra embaralha as faixas. Nenhum texto é interpretado no navegador.
  function sample(items) {
    const pool=[...items];
    for(let i=pool.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [pool[i],pool[j]]=[pool[j],pool[i]];
    }
    return pool;
  }
  function mockMix(input){
    const manual=input.type==='manual';
    const selected=input.artists.length?input.artists:artists.map(a=>({id:a.id}));
    const ids=[], shortages=[];
    for(const choice of selected){
      const a=artists.find(a=>a.id===choice.id);
      const possible=a.tracks.filter(t=>!manual || (choice.releases.includes(t.release)&&(!choice.trackIds.length||choice.trackIds.includes(t.id))));
      if(manual&&possible.length<choice.count) shortages.push(a.name+' tem '+possible.length+' de '+choice.count+' faixas solicitadas.');
      ids.push(...sample(possible).slice(0,manual?choice.count:possible.length).map(t=>t.id));
    }
    if(!manual&&ids.length<input.count)shortages.push('Há '+ids.length+' de '+input.count+' faixas solicitadas.');
    return {tracks:sample(ids).slice(0,input.count),shortages};
  }
  return {
    demo,
    async start(){
      if(!demo)return request('/workspace');
      await wait();
      return {artists,featured,playlists:library(),connected:false};
    },
    async generate(input){
      if(!demo)return request('/mixes/'+input.type,input);
      await wait();
      return mockMix(input);
    },
    async save(item){
      if(!demo)return request('/playlists/save',item);
      await wait();
      const saved={...item,id:item.id||'mix-'+Date.now()};
      commit([saved,...library().filter(p=>p.id!==saved.id)]);
      return saved;
    },
    async remove(id){
      if(!demo)return request('/playlists/delete',{id});
      await wait();
      commit(library().filter(p=>p.id!==id));
      return {deleted:true};
    },
    async scan(item){
      if(!demo)return request('/duplicates/scan',{id:item.id,tracks:item.tracks});
      await wait();
      return {positions:item.tracks.flatMap((id,i)=>item.tracks.indexOf(id)===i?[]:[i])};
    },
    async clean(item,positions){
      if(!demo)return request('/duplicates/remove',{id:item.id,tracks:item.tracks,positions});
      await wait();
      const list=library(), stored=list.find(p=>p.id===item.id);
      if(!stored||JSON.stringify(stored.tracks)!==JSON.stringify(item.tracks))throw new Error('A playlist mudou. Recarregue a página e analise novamente.');
      const cleaned={...stored,tracks:stored.tracks.filter((id,i)=>!positions.includes(i)||stored.tracks.indexOf(id)===i)};
      commit(list.map(p=>p.id===item.id?cleaned:p));
      return cleaned;
    },
    connect(){onlyAPI(); location.assign(base+'/spotify/connect')},
    publish(item){onlyAPI(); return request('/spotify/playlists',item)}
  };
})();
