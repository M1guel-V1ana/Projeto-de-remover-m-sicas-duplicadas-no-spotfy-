const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const code = fs.readFileSync(__dirname+'/../dist/api.js','utf8')+'\nMixAPI';
const storage = new Map();
function client(mode,fetch){
  return vm.runInNewContext(code,{
    document:{querySelector:()=>({content:mode})},
    localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},
    fetch,AbortController,setTimeout,clearTimeout
  });
}
(async()=>{
  const api = client('demo',()=>{throw Error('Acesso inesperado à rede')});
  const {playlists,connected}=await api.start();
  assert.equal(connected,false);
  assert.throws(()=>api.connect());
  assert.throws(()=>api.publish({}));
  const item=playlists[0];
  const {positions}=await api.scan(item);
  assert.equal(positions.join(','),'3,5,7');
  const cleaned=await api.clean(item,positions);
  assert.equal(cleaned.tracks.length,5);
  await assert.rejects(api.clean(item,positions));
  const input={type:'manual',count:6,artists:[
    {id:'a0',count:2,releases:['Álbum'],trackIds:['t0-0','t0-2']},
    {id:'a1',count:4,releases:['EP'],trackIds:[]}
  ]};
  const result=await api.generate(input);
  assert.equal(result.tracks.length,5);
  assert.equal(result.shortages.length,1);
  assert.ok(result.tracks.includes('t0-0')&&result.tracks.includes('t0-2'));
  assert.equal(result.tracks.filter(id=>id.startsWith('a1-s')).length,3);
  const smart={type:'smart',count:5,prompt:'Uma viagem',artists:[{id:'a0'}],mood:'Animado',preference:'Sucessos'};
  const generated=await api.generate(smart);
  assert.equal(new Set(generated.tracks).size,5);
  const saved=await api.save({title:'Teste',tracks:generated.tracks});
  await api.save({...saved,title:'Editada'});
  assert.equal((await api.start()).playlists[0].title,'Editada');
  await api.remove(saved.id);
  assert.equal((await api.start()).playlists.length,1);
  const server=client('api',async(path,opts)=>{
    assert.equal(path,'/api/v1/mixes/smart');
    assert.deepEqual(JSON.parse(opts.body),smart);
    return {ok:false,json:async()=>({message:'Falha controlada'})};
  });
  await assert.rejects(server.generate(smart),/Falha controlada/);
  console.log('OK — catálogo, filtros, insuficiência, limpeza, persistência, bloqueio do Spotify e erro REST.');
})().catch(e=>{console.error(e);process.exitCode=1});
