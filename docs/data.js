export const start = '2027/1';
export const catalog = [
 ['MAT','Matemática Aplicada',4,0,[]],['FIS','Física Aplicada',4,0,[]],
 ['CI','Controle I',4,0,['MAT']],['CII','Controle II',4,2,['CI']],
 ['INT','Integração de Sistemas',4,1,['CII','PLC']],['CAP','Projeto Final',4,2,['INT']],
 ['PRG','Programação',4,0,[]],['PLC','Automação com CLP',4,0,['PRG']],
 ['CIR','Circuitos',4,0,['FIS']],['INS','Instrumentação',4,0,['CIR']],
 ['IOT','Redes Industriais',4,2,['PLC']],['SIM','Simulação',4,1,['MAT']],
 ['VIS','Visão Computacional',4,0,['PRG']],
].map(([id,name,credits,offering,requires])=>({id,name,credits,offering,requires}));
export const defaultPassed=['MAT','FIS','PRG','CIR','PLC'];
