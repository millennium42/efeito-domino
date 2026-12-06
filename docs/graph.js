import init,{RelateDb} from './vendor/relate.js';
export async function graph(catalog, module) {
 await init(module ? {module_or_path:module} : undefined);
 const db=new RelateDb();
 const run=(q,p)=>{const result=JSON.parse(db.execute(q,p?JSON.stringify(p):null));if(result.error)throw new Error(String(result.error));return result.rows;};
 for(const {id,name,credits,offering} of catalog)run('CREATE (:Curso {id:$id,nome:$name,creditos:$credits,oferta:$offering})',{id,name,credits,offering});
 for(const c of catalog)for(const req of c.requires)run('MATCH (a:Curso {id:$a}), (b:Curso {id:$b}) CREATE (a)-[:EXIGE]->(b)',{a:c.id,b:req});
 return {
  courses:()=>{const cs=run('MATCH (c:Curso) RETURN c.id AS id, c.nome AS name, c.creditos AS credits, c.oferta AS offering');const links=run('MATCH (c:Curso)-[:EXIGE]->(p:Curso) RETURN c.id AS id,p.id AS req');return cs.map(c=>({...c,requires:links.filter(x=>x.id===c.id).map(x=>x.req)}));},
  paths:(id)=>run('MATCH p=(c:Curso)-[:EXIGE*1..12]->(r:Curso {id:$id}) RETURN c.id AS id, [n IN nodes(p) | n.id] AS chain',{id}).sort((a,b)=>a.chain.length-b.chain.length),
  close:()=>db.free(),
 };
}
