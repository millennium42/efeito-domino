export function termName(index){return `${2027+Math.floor(index/2)}/${index%2+1}`;}
export function validate(courses){
 if(courses.length>16) throw Error('A demo suporta até 16 disciplinas.');
 const map=new Map(courses.map(c=>[c.id,c]));
 if(map.size!==courses.length)throw Error('Disciplina duplicada.');
 const seen=new Set(),active=new Set();
 function visit(id){
  if(active.has(id))throw Error('Ciclo nos pré-requisitos.');
  if(seen.has(id))return;
  const c=map.get(id);
  if(!c||!Number.isInteger(c.credits)||c.credits<1||![0,1,2].includes(c.offering))throw Error('Grade inválida.');
  active.add(id);c.requires.forEach(visit);active.delete(id);seen.add(id);
 }
 for(const c of courses)visit(c.id);
}
export function plan(courses,{passed=[],limit=12,defer=null,horizon=12,reference=null,notBefore={},limits={}}={}){
 validate(courses);
 const bits=Object.fromEntries(courses.map((c,i)=>[c.id,1<<i]));
 const all=(1<<courses.length)-1;
 const start=passed.reduce((m,id)=>m|(bits[id]??0),0);
 const prepared=courses.map(c=>({...c,bit:bits[c.id],need:c.requires.reduce((m,id)=>m|bits[id],0)}));
 let states=new Map([[start,{lists:[],cost:0,fill:0}]]);
 for(let term=0;term<horizon;term++){
  if(states.has(all))return finish(states.get(all).lists,term-1);
  const next=new Map(), termLimit=limits[term]??limit;
  for(const [done,state] of states){
   const eligible=prepared.filter(c=>!(done&c.bit)&&(done&c.need)===c.need&&(!c.offering||c.offering===term%2+1)&&term>=(notBefore[c.id]??0)&&!(term===0&&c.id===defer));
   function combine(i,taken,credits,list,cost){
    if(i===eligible.length){
     const mask=done|taken;
     const fill=reference&&term===0?credits:state.fill;
     const previous=next.get(mask);
     if(!previous||fill>previous.fill||(fill===previous.fill&&cost<previous.cost))next.set(mask,{lists:[...state.lists,list],cost,fill});
     return;
    }
    const c=eligible[i];
    if(credits+c.credits<=termLimit)combine(i+1,taken|c.bit,credits+c.credits,[...list,c.id],cost+(reference&&reference[c.id]!==undefined?Math.abs(term-reference[c.id]):term));
    combine(i+1,taken,credits,list,cost);
   }
   combine(0,0,0,[],state.cost);
  }
  states=next;
 }
 if(states.has(all))return finish(states.get(all).lists,horizon-1);
 const best=[...states.values()].sort((a,b)=>b.lists.flat().length-a.lists.flat().length||a.cost-b.cost)[0];
 return finish(best.lists,null);
 function finish(lists,end){return {lists,end,when:Object.fromEntries(lists.flatMap((ids,t)=>ids.map(id=>[id,t])))};}
}
