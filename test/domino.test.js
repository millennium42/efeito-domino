import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {graph} from '../docs/graph.js';
import {catalog,defaultPassed} from '../docs/data.js';
import {plan,validate,termName} from '../docs/planner.js';
test('Relate real: carrega 13 cadeiras e encontra cadeia transitiva',async()=>{
 const db=await graph(catalog,await readFile(new URL('../docs/vendor/relate_bg.wasm',import.meta.url)));
 const data=db.courses();assert.equal(data.length,13);
 assert.deepEqual(db.paths('CI').find(x=>x.id==='CAP')?.chain,['CAP','INT','CII','CI']);
 const a=plan(data,{passed:defaultPassed});
 const b=plan(data,{passed:defaultPassed,defer:'CI',reference:a.when});
 assert.equal(termName(a.when.CII),'2027/2');assert.equal(termName(b.when.CII),'2028/2');
 assert.equal(b.end-a.end,2);
 assert.ok(b.lists[0].some(id=>a.when[id]>0), "uses the free slot to move a course forward");
 db.close();
});
test('limite de créditos, ofertas e pré-requisitos em todos os semestres',()=>{
 for(const limit of [8,12,16,20]){
 const {lists,end}=plan(catalog,{passed:defaultPassed,limit,defer:'CI'});
 assert.notEqual(end,null);
 const done=new Set(defaultPassed);
 lists.forEach((ids,t)=>{
 const cs=ids.map(id=>catalog.find(c=>c.id===id));
 assert.ok(cs.reduce((n,c)=>n+c.credits,0)<=limit);
 for(const c of cs){assert.ok(c.requires.every(r=>done.has(r)));assert.ok(!c.offering||c.offering===t%2+1);}
 ids.forEach(id=>done.add(id));});
 assert.equal(done.size,catalog.length);
 }
});
test('grade cíclica é rejeitada',()=>assert.throws(()=>validate([{id:'a',credits:1,offering:0,requires:['a']}]),/Ciclo/));
test('horizonte insuficiente não vira conclusão fictícia',()=>assert.equal(plan(catalog,{horizon:1}).end,null));
