import {catalog,defaultPassed} from './data.js';
import {graph} from './graph.js';
import {plan,termName} from './planner.js?v=3';
import {journeys,configs,compare} from './journeys.js?v=3';

const $=id=>document.getElementById(id);
const el=(tag,txt,cls)=>{const e=document.createElement(tag);if(txt!==undefined)e.textContent=txt;if(cls)e.className=cls;return e;};
const opt=(value,label)=>{const o=el('option',label);o.value=value;return o;};
const date=t=>t===-1?'Já concluída':Number.isFinite(t)?termName(t):'Fora do horizonte';
const offering=c=>c.offering?`Só no ${c.offering}º semestre`:'Nos dois semestres';
const query=new URLSearchParams(location.search);
let j=journeys.find(x=>x.id===query.get('j'))||journeys[0];
let passed=new Set(query.has('p')?query.get('p').split(',').filter(id=>catalog.some(c=>c.id===id)):defaultPassed);
let db,courses,byId,current;
const notes={delay:'Adie a disciplina em relação ao semestre previsto no plano base.',retry:'Selecione uma cadeira que o plano base tratava como concluída. O novo plano simula refazê-la.',load:'O plano base mantém 12 créditos. O novo teto vale em todos os semestres.',pause:'A pausa deixa os primeiros semestres do novo cenário sem disciplinas.'};
const attr=(id,value)=>{const o=$ (id);if([...o.options].some(x=>x.value===String(value)))o.value=String(value);};
const csvCell=s=>'"'+String(s).replaceAll('"','""')+'"';

function updateForm(course){
 const retry=j.mode==='retry';
 const list=courses.filter(c=>retry===passed.has(c.id));
 $('course').replaceChildren(...list.map(c=>opt(c.id,c.name)));
 attr('course',course||j.course);
 $('course-field').hidden=!(retry||j.mode==='delay');
 $('delay-field').hidden=!(j.mode==='pause'||j.mode==='delay');
 $('limit-field').hidden=j.mode!=='load';
 $('case-note').textContent=notes[j.mode];
 $('passed-count').textContent=`${passed.size}/${courses.length}`;
 for(const button of $('journeys').children)button.setAttribute('aria-pressed',String(button.dataset.journey===j.id));
}
function setJourney(next){
 j=next;attr('delay',j.delay||1);attr('limit',j.limit);updateForm();render();
}
function showPlans(a,b,conf,changes){
 const only=$('changes').checked;
 const last=Math.max(a.lists.length,b.lists.length);
 const paused=idx=>conf.option.limits?.[idx]===0;
 $('plans').replaceChildren(...[[a,'Plano base',false],[b,'Novo cenário',true]].map(([p,title,alt])=>{
  const card=el('article');card.append(el('h3',title));let shown=0;
  for(let i=0;i<last;i++){
   const ids=p.lists[i]??[];
   const visible=only?ids.filter(id=>changes.some(x=>x.id===id)):ids;
   const pause=alt&&paused(i);
   if((i>=p.lists.length||only&&!visible.length)&&!pause)continue;
   const row=el('section'), top=el('div',undefined,'term'), chips=el('div',undefined,'classes');
   top.append(el('strong',termName(i)),el('span',ids.reduce((n,id)=>n+byId[id].credits,0)+' cr no total'));
   for(const id of visible){
    const c=changes.find(x=>x.id===id);
    chips.append(el('span',byId[id].name,'pill'+(alt&&c?(c.later?' later':' earlier'):'')));
   }
   if(!visible.length)chips.append(el('span',pause?'Pausa planejada':'Sem disciplinas neste semestre','empty'));
   row.append(top,chips);card.append(row);shown++;
  }
  if(!shown)card.append(el('p',only?'Nenhuma mudança neste plano.':'Sem disciplinas no horizonte.','empty'));
  return card;
 }));
}
function render(){
 try{
 const course=$('course').value, delay=Number($('delay').value),limit=Number($('limit').value);
 if((j.mode==='retry'||j.mode==='delay')&&!course){
  $('status').textContent=j.mode==='retry'?'Marque uma cadeira como concluída no plano base para simular refazê-la.':'Todas as cadeiras já estão marcadas como concluídas. Edite o histórico para testar outro plano.';$('result').hidden=true;current=null;return;
 }
 const input={mode:j.mode,course,delay,limit,passed};
 const a=plan(courses,configs(input).base);
 const conf=configs(input,a.when),b=plan(courses,{...conf.option,reference:a.when});
 const changes=compare(courses,a,b,conf.base.passed,conf.option.passed);
 const later=changes.filter(x=>x.later),earlier=changes.filter(x=>!x.later);
 const delta=a.end!==null&&b.end!==null?b.end-a.end:null;
 $('impact').textContent=delta===null?'Plano incompleto em 6 anos':delta===0?'Mesmo prazo de conclusão':`${Math.abs(delta)} semestre${Math.abs(delta)===1?'':'s'} ${delta>0?'a mais':'a menos'}`;
 $('impact-copy').textContent=`Plano base: ${a.end===null?'incompleto':date(a.end)} · Novo cenário: ${b.end===null?'incompleto':date(b.end)}.`;
 $('delayed').textContent=later.length;$('advanced').textContent=earlier.length;
 showPlans(a,b,conf,changes);
 const key=[j.id,course,delay,limit,...passed].join('|');
 const chosen=current?.key===key?$('chainTarget').value:null;
 const paths=course&&(j.mode==='delay'||j.mode==='retry')?db.paths(course):[];
 const deepest=paths.filter(p=>changes.some(c=>c.id===p.id&&c.later)).sort((p,q)=>q.chain.length-p.chain.length)[0];
 $('chainTarget').replaceChildren(...changes.map(c=>opt(c.id,c.name)));
 attr('chainTarget',chosen||deepest?.id);
 $('chainTarget').parentElement.hidden=!changes.length;
 current={a,b,course,delay,limit,changes,paths,key,conf};
 explain();
 const pulled=earlier.filter(c=>Number.isFinite(c.to)).sort((x,y)=>x.to-y.to)[0];
 $('alternative').textContent=pulled?`Dá pra adiantar ${pulled.name} para ${date(pulled.to)}.`:delta===null?'Tente mais créditos ou uma pausa menor e compare de novo.':'O novo plano não adianta nenhuma cadeira em relação ao plano base.';
 $('status').textContent='';$('result').hidden=false;
 }catch(e){$('status').textContent='Não deu pra calcular o cenário: '+e.message;$('result').hidden=true;current=null;}
}
function explain(){
 const out=$('explain');out.replaceChildren();
 const change=current?.changes.find(c=>c.id===$('chainTarget').value);
 if(!change){out.append(el('p','Nenhuma cadeira mudou de semestre neste cenário.'));return;}
 const path=current.paths.find(x=>x.id===change.id);
 const {from,to}=change;
 out.append(el('p',`${change.name}: ${date(from)} → ${date(to)}. ${offering(change)}.`));
 if(path){
  const seq=el('div',undefined,'chain');
  const chain=[...path.chain].reverse();
  chain.forEach((id,i)=>{if(i)seq.append(el('b','→'));seq.append(el('span',byId[id].name));});out.append(seq);
  for(let i=1;i<chain.length;i++){
   const annual=current.changes.find(c=>c.id===chain[i]);
   const prerequisiteTerm=current.b.when[chain[i-1]];
   if(annual?.offering&&annual.later&&Number.isFinite(annual.from)&&Number.isFinite(annual.to)&&prerequisiteTerm>=annual.from){
    out.append(el('p',`${annual.name} só é ofertada no ${annual.offering}º semestre de cada ano. Como o pré-requisito não fica pronto antes da oferta de ${date(annual.from)}, ela passa pra ${date(annual.to)}.`,'window-note'));
    break;
   }
  }
 }else if(j.mode==='pause'){
  out.append(el('p','O novo plano começa com um intervalo sem aulas e recalcula as ofertas disponíveis na volta.'));
 }else if(j.mode==='load'){
  out.append(el('p','O novo teto reorganiza as cadeiras entre os semestres. As ofertas e os pré-requisitos continuam valendo.'));
 }else if(change.id===current.course){
  out.append(el('p',j.mode==='retry'?'O novo plano precisa incluir a cadeira novamente.':'Esta é a cadeira que tu decidiu adiar.'));
 }else{
  out.append(el('p','Esta cadeira não depende diretamente da tua decisão. A data mudou na reorganização do plano pelas ofertas e pelos créditos disponíveis.'));
 }
}
function renderCatalog(){
 const n=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const text=n($('search').value.trim());
 const matches=courses.filter(c=>n(c.name+' '+c.id).includes(text));
 $('courses').replaceChildren(...matches.map(c=>{
  const d=el('details'), label=el('summary');
  label.append(el('code',c.id),' · '+c.name);d.append(label,el('p',`${c.credits} créditos · ${offering(c)}.`),
  el('p',c.requires.length?'Exige: '+c.requires.map(id=>byId[id].name).join(', ')+'.':'Não exige pré-requisitos.'));
  const impact=[...new Set(db.paths(c.id).map(p=>p.id))].map(id=>byId[id].name);
  if(impact.length)d.append(el('p','Destrava, se as demais condições forem cumpridas: '+impact.join(', ')+'.'));return d;
 }));
 if(!matches.length)$('courses').append(el('p','Nenhuma cadeira encontrada.'));
}
function scenarioLink(){
 const url=new URL(location.href);url.hash='';url.search='';
 for(const [key,value] of Object.entries({j:j.id,c:current.course,d:current.delay,l:current.limit,p:[...passed].join(',')}))url.searchParams.set(key,value);
 return url.href;
}
try{
 db=await graph(catalog);courses=db.courses();byId=Object.fromEntries(courses.map(c=>[c.id,c]));
 for(const s of journeys){
  const button=el('button',undefined,'journey');button.type='button';button.dataset.journey=s.id;
  button.append(el('em',s.icon),el('strong',s.title),el('small',s.desc));button.onclick=()=>setJourney(s);$('journeys').append(button);
 }
 for(const c of courses){
  const label=el('label'), box=el('input');box.type='checkbox';box.checked=passed.has(c.id);box.value=c.id;
  box.onchange=()=>{if(box.checked)passed.add(c.id);else passed.delete(c.id);updateForm($('course').value);render();};
  label.append(box,' '+c.name);$('passed').append(label);
 }
 attr('delay',query.get('d')||j.delay||1);attr('limit',query.get('l')||j.limit);
 updateForm(query.get('c'));render();renderCatalog();
 for(const id of ['limit','course','delay','changes'])$(id).onchange=render;
 $('chainTarget').onchange=explain;$('search').oninput=renderCatalog;
 $('reset').onclick=()=>{passed=new Set(defaultPassed);for(const box of $('passed').querySelectorAll('input'))box.checked=passed.has(box.value);$('changes').checked=true;setJourney(journeys[0]);};
 $('copy').onclick=async()=>{
  if(!current)return;
  const href=scenarioLink();
  try{await navigator.clipboard.writeText(href);$('feedback').textContent='Link copiado.';}
  catch{const input=el('input');input.readOnly=true;input.setAttribute('aria-label','Link do cenário');input.value=href;$('feedback').replaceChildren(input);input.select();}
 };
 $('export').onclick=()=>{
  if(!current)return;
  const primary=current.conf;
  const rows=[['Disciplina','Plano base','Novo cenário','Créditos'],...courses.map(c=>[c.name,date(primary.base.passed.includes(c.id)?-1:current.a.when[c.id]),date(primary.option.passed.includes(c.id)?-1:current.b.when[c.id]),c.credits])];
  const url=URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.map(csvCell).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
  const a=el('a');a.href=url;a.download='efeito-domino-comparacao.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$('feedback').textContent='CSV gerado.';
 };
}catch(e){$('status').textContent='Não consegui iniciar o Relate: '+e.message;}
