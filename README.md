# Efeito Dominó · Enrollment impact simulator

**Postpone one course. See what it delays, why, and what you can take instead.**

Built for the Relate by Neo4j Hackathon. The demo UI is in Brazilian Portuguese and the catalog is fictional; there is no affiliation with UFSM.

**[Live demo](https://millennium42.github.io/efeito-domino/) · [60-second English guide](https://millennium42.github.io/efeito-domino/guide-en.html) · [Persistent Relate store](docs/catalog.rl)**

## Run locally

Requirements: Python 3 for the static server; Node.js 22+ for tests. No API keys or npm installation.

```sh
npm start
# Open http://localhost:8000/
npm test
```

On launch, leave **Controle I** selected and the default 12-credit limit. The base plan takes **Controle II** in 2027/2. Deferring **Controle I** moves **Controle II** to 2028/2 because its prerequisite must be completed first and it is offered only in even-numbered terms. The explanation opens on **Projeto Final** (Capstone), with the full prerequisite chain and the missed annual offering. Set **Disciplina** to **Controle II** to check the regression case: deferring it by one term moves it from 2027/2 to 2028/2, rather than leaving the baseline unchanged. Uncheck **Só mudanças** to see both complete plans.

## Relate usage

The browser creates a real Relate database via `@relate/relate-wasm` 1.5.0. Cypher ingests a reproducible seed from `docs/data.js`; the UI does not fake the graph with a JavaScript copy of the data. The solver consumes the graph's course and edge query results, and Cypher variable-length path queries produce the explanation traces. The default seeded graph and paths are recreated on every load. The public demo builds an in-memory graph so it can run without a server; the equivalent persistent graph for inspection is committed as `docs/catalog.rl`. Data stays on the device. See the upstream Apache-2.0 license in `docs/vendor/LICENSE`.

## Inspect the persistent Relate store

With Python 3.9+ (a virtual environment is recommended):

```sh
python -m pip install relate-db==1.5.0
python tools/relate_store.py inspect
```

Expected: **13 courses, 11 prerequisite links**, including the path from `Controle I` to `Projeto Final`. The inspector opens the file in read-only mode. The same catalog and direction of relationships are used in the browser and in the native store. To compare all persisted links with the browser catalog, use `python tools/relate_store.py verify`. To regenerate it from `docs/data.js`, use `python tools/relate_store.py build`. The last two commands also require Node.js.

## Planning model

The planner explores feasible credit-bounded subsets term by term, preserving the lowest movement cost for each completed-course state. It minimizes terms to completion, then unused capacity in the first term and movement relative to the baseline for the comparison. It assumes known offerings, no seat limits, passing enrolled courses, and all modeled courses required. It does not predict enrollment or approve schedules. An incomplete six-year horizon is shown explicitly.

## GitHub Pages

Use a new public repository. Push the contents of this folder to `main`. In **Settings → Pages**, choose **Deploy from a branch → main → /docs → Save**. The site is fully static and its assets are relative, so no GitHub Actions setup is needed. Add the repository topic **relate**, as required by the hackathon. Verify the published page loads and shows the expected change in the default scenario.

AI-assisted development: ChatGPT assisted with initial design, code, documentation, and test preparation. Review this disclosure before submitting and add any further AI use.

## Jornadas da versão 2

- **Adiar uma cadeira:** escolha o componente e a duração do adiamento.
- **Refazer uma cadeira:** remova do histórico simulado uma disciplina que o plano base considerava concluída e recalcule as dependentes.
- **Ajustar a carga:** compare o teto de 12 créditos com outro teto.
- **Pausar os estudos:** deixe de um a três semestres sem matrículas antes de retomar.
- Explore as dependências no catálogo, copie um link que guarda apenas parâmetros fictícios na URL ou baixe um CSV comparativo.

Referências de projeto, não dependências em produção: [about-my-tool-box](https://github.com/CodeHouse042/about-my-tool-box) para documentar e verificar a entrega; [frontend-design](https://github.com/anthropics/skills/tree/main/skills/frontend-design) para direção visual e hierarquia tipográfica; [histórico do projeto FonoLife](https://github.com/millennium42/fonolifeProd) como referência de organizar o produto por jornada. Nenhum código desses repositórios foi copiado.
