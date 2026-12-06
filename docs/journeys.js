export const journeys = [
 {id:'annual',icon:'01',title:'Adiar uma cadeira',desc:'Perdi a oferta deste semestre.',mode:'delay',course:'CI',delay:1,limit:12},
 {id:'retry',icon:'02',title:'Refazer uma cadeira',desc:'Uma reprovação mudou meu plano.',mode:'retry',course:'CIR',delay:0,limit:12},
 {id:'work',icon:'03',title:'Ajustar a carga',desc:'Preciso conciliar estudo e trabalho.',mode:'load',course:'CI',delay:1,limit:8},
 {id:'pause',icon:'04',title:'Pausar os estudos',desc:'Vou ficar um semestre sem cursar.',mode:'pause',course:'CI',delay:1,limit:12},
];
export function configs({mode,course,delay,limit,passed}, baseWhen) {
 const base={limit:12,passed:[...passed]};
 const option={limit:12,passed:[...passed]};
 if(mode==='delay'&&baseWhen){
  const original=baseWhen[course];
  if(!Number.isInteger(original)||original<0)throw Error('A cadeira não tem data no plano base. Não é possível calcular o adiamento.');
  option.notBefore={[course]:original+delay};
 }
 if(mode==='retry')option.passed=option.passed.filter(id=>id!==course);
 if(mode==='load')option.limit=limit;
 if(mode==='pause')option.limits=Object.fromEntries(Array.from({length:delay},(_,i)=>[i,0]));
 return {base,option};
}
export function compare(courses,a,b,basePassed,optionPassed){
 const slot=(plan,prev,id)=>prev.includes(id)?-1:plan.when[id]??Infinity;
 return courses.flatMap(c=>{
  const from=slot(a,basePassed,c.id),to=slot(b,optionPassed,c.id);
  return from===to?[]:[{...c,from,to,later:to>from}];
 }).sort((x,y)=>Number(y.later)-Number(x.later)||(x.from-y.from)||x.name.localeCompare(y.name,'pt-BR'));
}
