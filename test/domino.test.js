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

import {configs,compare} from '../docs/journeys.js';
const scenario=(mode,overrides={})=>configs({mode,course:'CIR',delay:1,limit:8,passed:new Set(defaultPassed),...overrides});
test('refazer Circuitos devolve a cadeira ao plano e recalcula Instrumentação',()=>{
 const c=scenario('retry'),a=plan(catalog,c.base),b=plan(catalog,c.option);
 const moves=compare(catalog,a,b,c.base.passed,c.option.passed);
 assert.equal(moves.find(x=>x.id==='CIR').from,-1);
 assert.ok(b.when.INS>b.when.CIR);
});
test('pausa em dois semestres impede todas as matrículas na janela',()=>{
 const c=scenario('pause',{delay:2}),b=plan(catalog,c.option);
 assert.deepEqual(b.lists.slice(0,2),[[],[]]);assert.ok(b.when.CI>=2);
});
test('adiamento múltiplo de semestre respeita a próxima oferta anual',()=>{
 const args={mode:'delay',course:'CI',delay:2,limit:12,passed:new Set(defaultPassed)};
 const a=plan(catalog,configs(args).base),b=plan(catalog,configs(args,a.when).option);
 assert.equal(b.when.CI,2);assert.equal(b.when.CII,3);
});
test('reduzir teto não muda plano base nem viola limite',()=>{
 const c=scenario('load'),a=plan(catalog,c.base),b=plan(catalog,c.option);
 assert.equal(c.base.limit,12);assert.ok(b.end>=a.end);
 assert.ok(b.lists.every(ids=>ids.reduce((n,id)=>n+catalog.find(c=>c.id===id).credits,0)<=8));
});
test('oferta anual e créditos incompatíveis não inventam um plano de conclusão',()=>{
 const data=[{id:'x',name:'Laboratório',credits:6,offering:2,requires:[]}];
 assert.equal(plan(data,{limit:4}).end,null);
 assert.equal(plan(data,{limit:8}).when.x,1);
});


test('adiar Controle II por um semestre conta a partir da data no plano base',()=>{
 const args={mode:'delay',course:'CII',delay:1,limit:12,passed:new Set(defaultPassed)};
 const a=plan(catalog,configs(args).base);
 const b=plan(catalog,{...configs(args,a.when).option,reference:a.when});
 assert.equal(termName(a.when.CII),'2027/2');
 assert.equal(termName(b.when.CII),'2028/2');
 assert.equal(termName(b.when.CAP),'2029/2');
});
test('adiamento sem data-base informa o limite em vez de fabricar uma data',()=>{
 assert.throws(()=>configs({mode:'delay',course:'absent',delay:1,limit:12,passed:[]},{}),/não tem data/);
});
