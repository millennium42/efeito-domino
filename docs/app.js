import {catalog,defaultPassed} from './data.js';
import {graph} from './graph.js';
import {plan,termName} from './planner.js';
const $=id=>document.getElementById(id);
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;};
const opt=(value,label)=>{const o=el('option',label);o.value=value;return o;};
let db, courses, byId, current;
const passed=new Set(defaultPassed);
function pickCourse(){
 const prev=$('course').value||'CI';
 $('course').replaceChildren(...courses.filter(c=>!passed.has(c.id)).map(c=>opt(c.id,c.name)));
 if([...$('course').options].some(o=>o.value===prev))$('course').value=prev;
}
function render(){
 const defer=$('course').value, limit=Number($('limit').value);
 if(!defer){$('status').textContent='Todas as disciplinas estão marcadas como concluídas.';$('result').hidden=true;return;}
 try{
 const a=plan(courses,{passed:[...passed],limit});
 const b=plan(courses,{passed:[...passed],limit,defer,reference:a.when});
 const delta=a.end!==null&&b.end!==null?b.end-a.end:null;
 const shifts=courses.filter(c=>!passed.has(c.id)&&a.when[c.id]!==b.when[c.id]);
 const later=shifts.filter(c=>(b.when[c.id]??Infinity)>(a.when[c.id]??Infinity));
 const earlier=shifts.filter(c=>(b.when[c.id]??Infinity)<(a.when[c.id]??Infinity));
 $('impact').textContent=delta===null?'Rota incompleta em 6 anos':delta===0?'Sem atraso na formatura':`+${delta} semestre${delta===1?'':'s'} no plano`;
 $('impact-copy').textContent=delta===null?'O horizonte de simulação não cobre todas as obrigatórias.':`Conclusão das obrigatórias: ${termName(a.end)} → ${termName(b.end)}.`;
 $('delayed').textContent=later.length;$('advanced').textContent=earlier.length;
 $('status').textContent='';$('result').hidden=false;
 const changesOnly=$('changes').checked;
 $('plans').replaceChildren(...[[a,'Plano base'],[b,'Se eu adiar '+byId[defer].name]].map(([p,title])=>{
  const card=el('article');card.append(el('h3',title));let visible=0;
  p.lists.forEach((ids,i)=>{
   const filtered=changesOnly?ids.filter(id=>shifts.some(c=>c.id===id)):ids;
   if(!filtered.length)return;visible++;
   const row=el('section'), top=el('div',undefined,'term'), chips=el('div',undefined,'classes');
   top.append(el('strong',termName(i)),el('span',ids.reduce((n,id)=>n+byId[id].credits,0)+' cr no total'));
   for(const id of filtered)chips.append(el('span',byId[id].name,'pill'+(p===b&&later.some(c=>c.id===id)?' later':p===b&&earlier.some(c=>c.id===id)?' earlier':'')));
   row.append(top,chips);card.append(row);
  });
  if(!visible)card.append(el('p',changesOnly?'Nenhuma mudança neste plano.':'Sem disciplinas no horizonte.','empty'));
  return card;
 }));
 const paths=db.paths(defer).filter(p=>later.some(c=>c.id===p.id));
 const options=[...new Set(paths.map(p=>p.id))];
 $('chainTarget').replaceChildren(...options.map(id=>opt(id,byId[id].name)));
 $('chainTarget').hidden=!options.length;
 current={a,b,defer,paths};explain();
 const pull=earlier.find(c=>b.when[c.id]===0)||earlier[0];
 $('alternative').textContent=pull?`Pra ocupar o espaço: adianta ${pull.name} pra ${termName(b.when[pull.id])}.`:'Neste cenário, não há cadeira que o plano encontre para adiantar.';
 }catch(e){$('status').textContent='Não foi possível simular: '+e.message;$('result').hidden=true;}
}
function explain(){
 if(!current)return;
 const {a,b,defer,paths}=current, id=$('chainTarget').value, container=$('explain');
 container.replaceChildren();
 const path=paths.find(x=>x.id===id);
 if(!path){container.append(el('p',`Não apareceu atraso por pré-requisito ligado a ${byId[defer].name}. Outras mudanças podem ser efeito da oferta ou do limite de créditos.`));return;}
 const chain=el('div',undefined,'chain');
 [...path.chain].reverse().forEach((c,i)=>{if(i)chain.append(el('b','→'));chain.append(el('span',byId[c].name));});
 const c=byId[id], baseline=a.when[id], changed=b.when[id];
 const date=t=>t===undefined?'fora do horizonte':termName(t);
 const yr=c.offering?` Oferta simulada: só no ${c.offering}º semestre de cada ano.`:' Oferta simulada: nos dois semestres.';
 container.append(chain,el('p',`${c.name}: ${date(baseline)} → ${date(changed)}.`+yr));
}
try{
 db=await graph(catalog);courses=db.courses();byId=Object.fromEntries(courses.map(c=>[c.id,c]));
 for(const c of courses){
  const label=el('label');const box=el('input');box.type='checkbox';box.checked=passed.has(c.id);
  box.onchange=()=>{if(box.checked)passed.add(c.id);else passed.delete(c.id);pickCourse();render();};
  label.append(box,' '+c.name);$('passed').append(label);
 }
 pickCourse();$('course').disabled=false;render();
 for(const id of ['limit','course','changes'])$(id).onchange=render;
 $('chainTarget').onchange=explain;
}catch(e){$('status').textContent='Não consegui iniciar o Relate: '+e.message;}
