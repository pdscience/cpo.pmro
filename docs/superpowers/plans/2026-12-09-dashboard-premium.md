# Dashboard Premium Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Reformular o Dashboard com filtros globais, KPIs de execução orçamentária, gráficos SVG e mapa expandível em tela cheia, sem novas dependências.

**Architecture:** O recorte e as agregações saem da view para funções puras em `src/utils/dashboard.ts` e `src/utils/mapaOperacoes.ts`. `DashboardView` apenas orquestra; `src/components/dashboard/` concentra KPIs, gráficos, ranking, filtros e mapa. O mapa mantém a instância Leaflet existente e vira overlay por CSS — nada de recriar ou mover o DOM do mapa.

**Tech Stack:** Vue 3 + TypeScript + Pinia + Vue Router + Vite + Vitest + Tailwind v4 + Leaflet (já instalado).

**Spec:** Design aprovado na conversa de 2026-12-09 (Fase 1: mapa em tela cheia, filtros globais, KPIs, SVG puro, layout bento).

## Global Constraints

- Sem novas dependências: gráficos em SVG/CSS e mapa com o Leaflet já instalado.
- Fonte de dados única: `store.operacoesReais`; nenhuma chamada nova de rede.
- Tokens de tema existentes em `src/assets/main.css`; tema via `data-theme` no `<html>`.
- CRP é sempre `comandoRegional || crp`; município pode conter vários nomes separados por vírgula.
- Datas no formato `YYYY-MM-DD`; ano do recorte é `diaInicio.slice(0, 4)`.
- Nenhum `v-html` para dados da planilha; popups do mapa usam `escaparHtml`.
- Divisões por zero (recurso, efetivo, dias) resultam em `0`, nunca `NaN`/`Infinity`.
- Textos de interface em pt-BR.
- Validação final: `npx vitest run`, `npm run type-check`, `npm run build-only`.

## Review Focus

- Operação com dois municípios ("Ji-Paraná, Cacoal") conta em cada município no mapa/ranking, mas os KPIs não duplicam totais (Task 1 e Task 2).
- Recorte com recurso, efetivo ou dias zerados não pode produzir `NaN`/`Infinity` nos KPIs (Task 1).
- Busca e município devem funcionar com diferença de acento e caixa ("ji-parana" encontra "Ji-Paraná") (Task 1).
- Abrir/fechar a tela cheia precisa redimensionar o Leaflet (`invalidateSize`) e restaurar o scroll do `body` ao fechar, inclusive com `Esc` (Task 6).
- Nome de município ou operação vindo da planilha não pode ser interpretado como HTML no popup (Task 1 valida `escaparHtml`; Task 6 valida o uso).

---

### Task 1: Tipos e utilitários do dashboard

**Files:**
- Modify: `src/types/index.ts`
- Create: `src/utils/dashboard.ts`
- Test: `src/__tests__/dashboard.spec.ts`

**Interfaces:**
- Consumes: `Operacao` de `src/types/index.ts`.
- Produces:
  - `FiltrosDashboard { ano: number | null; crp: string; municipio: string; area: string; busca: string }`
  - `IndicadoresDashboard { totalOperacoes; recursoEmpregado; valorGasto; saldoRestante; percentualExecucao; efetivo; viaturas; dias; municipios; orgaos; urbana; rural; custoPorEfetivo; custoPorDia }` (todos `number`)
  - `ItemRanking { chave: string; quantidade: number; efetivo: number; recursoEmpregado: number; valorGasto: number }`
  - `FILTROS_VAZIOS: FiltrosDashboard`
  - `normalizarTexto(texto: string | null | undefined): string`
  - `escaparHtml(texto: string | null | undefined): string`
  - `municipiosDaOperacao(operacao: Pick<Operacao, "municipio">): string[]`
  - `anosDisponiveis(operacoes: Operacao[]): number[]`
  - `crpsDisponiveis(operacoes: Operacao[]): string[]`
  - `municipiosDisponiveis(operacoes: Operacao[]): string[]`
  - `areasDisponiveis(operacoes: Operacao[]): string[]`
  - `filtrarOperacoes(operacoes: Operacao[], filtros: FiltrosDashboard): Operacao[]`
  - `calcularIndicadores(operacoes: Operacao[]): IndicadoresDashboard`
  - `agruparPorMes(operacoes: Operacao[]): { mes: string; total: number }[]`
  - `agruparPorChave(operacoes: Operacao[], seletor: (op: Operacao) => string | string[], limite?: number): ItemRanking[]`
  - `topMunicipios(operacoes: Operacao[], limite?: number): ItemRanking[]`
  - `formatarMoeda(valor: number): string`
  - `formatarNumero(valor: number, casas?: number): string`
  - `formatarDataHora(iso: string | null): string`

- [ ] **Step 1: Escrever os testes falhando**

```ts
// src/__tests__/dashboard.spec.ts
import { describe, expect, it } from "vitest";

import type { Operacao } from "@/types";
import {
  FILTROS_VAZIOS,
  agruparPorChave,
  agruparPorMes,
  anosDisponiveis,
  calcularIndicadores,
  escaparHtml,
  filtrarOperacoes,
  formatarDataHora,
  municipiosDaOperacao,
} from "@/utils/dashboard";

function criarOperacao(overrides: Partial<Operacao> = {}): Operacao {
  return {
    id: "op-1",
    diaInicio: "2026-03-10",
    totalDias: 5,
    organizacaoPolicialMilitar: "1º BPM",
    municipio: "Porto Velho",
    empregoPoliciciamento: "APOIO POLICIAL",
    nomeOperacaoApoio: "Operação Centro",
    area: "URBANA",
    orgaoDemandante: "PMRO",
    numeroSei: "SEI-001",
    qtdeEfetivo: 20,
    qtdeViaturas: 4,
    recursoFinanceiroEmpregado: 10000,
    valorGasto: 8000,
    codOperacaoSiseg: "SISEG-1",
    comandoRegional: "CRP 1",
    crp: "CRP 1",
    status: "aprovado",
    createdAt: "2026-03-01T00:00:00.000Z",
    updatedAt: "2026-03-01T00:00:00.000Z",
    createdBy: "teste",
    updatedBy: "teste",
    ...overrides,
  };
}

const ops = [
  criarOperacao(),
  criarOperacao({
    id: "op-2",
    diaInicio: "2026-07-02",
    municipio: "Ji-Paraná, Cacoal",
    comandoRegional: "",
    crp: "CRP 2",
    area: "RURAL",
    orgaoDemandante: "DETRAN",
    numeroSei: "SEI-002",
    nomeOperacaoApoio: "Operação Fronteira",
    qtdeEfetivo: 30,
    qtdeViaturas: 6,
    totalDias: 10,
    recursoFinanceiroEmpregado: 30000,
    valorGasto: 24000,
  }),
  criarOperacao({ id: "op-3", diaInicio: "2025-05-20", municipio: "Vilhena" }),
];

const filtros = (extra: Partial<typeof FILTROS_VAZIOS> = {}) => ({
  ...FILTROS_VAZIOS,
  ano: 2026,
  ...extra,
});

describe("dashboard", () => {
  it("filtra pelo ano e devolve todas quando o ano é null", () => {
    expect(filtrarOperacoes(ops, filtros()).map((o) => o.id)).toEqual(["op-1", "op-2"]);
    expect(filtrarOperacoes(ops, filtros({ ano: null }))).toHaveLength(3);
  });

  it("filtra por CRP usando comandoRegional ou crp", () => {
    expect(filtrarOperacoes(ops, filtros({ crp: "CRP 1" })).map((o) => o.id)).toEqual(["op-1"]);
    expect(filtrarOperacoes(ops, filtros({ crp: "CRP 2" })).map((o) => o.id)).toEqual(["op-2"]);
  });

  it("filtra município composto e ignora caixa/acento na busca", () => {
    expect(filtrarOperacoes(ops, filtros({ municipio: "Cacoal" }))).toHaveLength(1);
    expect(filtrarOperacoes(ops, filtros({ busca: "ji-parana" })).map((o) => o.id)).toEqual([
      "op-2",
    ]);
    expect(filtrarOperacoes(ops, filtros({ busca: "detran" })).map((o) => o.id)).toEqual(["op-2"]);
  });

  it("filtra por área", () => {
    expect(filtrarOperacoes(ops, filtros({ area: "RURAL" })).map((o) => o.id)).toEqual(["op-2"]);
  });

  it("calcula os indicadores do recorte", () => {
    const ind = calcularIndicadores(filtrarOperacoes(ops, filtros()));
    expect(ind).toMatchObject({
      totalOperacoes: 2,
      recursoEmpregado: 40000,
      valorGasto: 32000,
      saldoRestante: 8000,
      efetivo: 50,
      viaturas: 10,
      dias: 15,
      municipios: 3,
      orgaos: 2,
      urbana: 1,
      rural: 1,
      custoPorEfetivo: 800,
    });
    expect(ind.percentualExecucao).toBeCloseTo(80);
    expect(ind.custoPorDia).toBeCloseTo(2666.67, 1);
  });

  it("não gera NaN com recurso, efetivo e dias zerados", () => {
    const ind = calcularIndicadores([
      criarOperacao({
        recursoFinanceiroEmpregado: 0,
        valorGasto: 0,
        qtdeEfetivo: 0,
        totalDias: 0,
      }),
    ]);
    expect(ind.percentualExecucao).toBe(0);
    expect(ind.custoPorEfetivo).toBe(0);
    expect(ind.custoPorDia).toBe(0);
    expect(Number.isNaN(ind.percentualExecucao)).toBe(false);
  });

  it("agrupa os 12 meses do ano", () => {
    const meses = agruparPorMes(filtrarOperacoes(ops, filtros()));
    expect(meses).toHaveLength(12);
    expect(meses[2]).toEqual({ mes: "Março", total: 1 });
    expect(meses[6]).toEqual({ mes: "Julho", total: 1 });
  });

  it("conta operação com dois municípios em cada um, sem duplicar o total", () => {
    const itens = agruparPorChave(filtrarOperacoes(ops, filtros()), (op) =>
      municipiosDaOperacao(op),
    );
    expect(itens.find((i) => i.chave === "Cacoal")?.quantidade).toBe(1);
    expect(itens.find((i) => i.chave === "Ji-Paraná")?.recursoEmpregado).toBe(30000);
    expect(calcularIndicadores(filtrarOperacoes(ops, filtros())).municipios).toBe(3);
  });

  it("ordena e limita os agrupamentos", () => {
    const itens = agruparPorChave(ops, (op) => op.municipio, 1);
    expect(itens).toHaveLength(1);
  });

  it("lista anos disponíveis em ordem decrescente", () => {
    expect(anosDisponiveis(ops)).toEqual([2026, 2025]);
  });

  it("escapa HTML vindo da planilha", () => {
    expect(escaparHtml('<img src=x onerror="alert(1)">')).toBe(
      "&lt;img src=x onerror=&quot;alert(1)&quot;&gt;",
    );
  });

  it("formata data/hora e trata valor vazio", () => {
    expect(formatarDataHora(null)).toBe("");
    expect(formatarDataHora(new Date(2026, 11, 9, 14, 30).toISOString())).toContain("14:30");
  });
});
```

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `npx vitest run src/__tests__/dashboard.spec.ts`
Expected: FAIL — não resolve `@/utils/dashboard`.

- [ ] **Step 3: Adicionar os tipos em `src/types/index.ts` e implementar `src/utils/dashboard.ts`**

Regras de implementação:
- `normalizarTexto`: `String(texto ?? "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim()`.
- `municipiosDaOperacao`: separa por vírgula, remove vazios e duplicados exatos.
- `anosDisponiveis`: anos válidos (`2000..2100`) de `diaInicio`, únicos e decrescentes.
- `crpsDisponiveis`/`municipiosDisponiveis`/`areasDisponiveis`: únicos, sem vazios, ordenados com `localeCompare(..., "pt-BR")`; municípios deduplicados por `normalizarTexto`.
- `filtrarOperacoes`: aplica ano, CRP (`comandoRegional || crp`), município (compara `normalizarTexto` de cada município da operação), área (normalizada) e busca (substring normalizada em `nomeOperacaoApoio`, `municipio`, `numeroSei`, `orgaoDemandante`, `empregoPoliciciamento`).
- `calcularIndicadores`: `municipios` conta municípios expandidos e únicos; `orgaos` conta `orgaoDemandante` únicos; `urbana`/`rural` contam área que contenha a palavra; `percentualExecucao = recursoEmpregado > 0 ? (valorGasto / recursoEmpregado) * 100 : 0`; custos usam `recursoEmpregado`.
- `agruparPorMes`: 12 meses fixos com nomes completos em pt-BR; usa o mês de `diaInicio.split("-")[1]`.
- `agruparPorChave`: acumula `quantidade` (1 por chave por operação), `efetivo`, `recursoEmpregado` e `valorGasto`; deduplica chaves dentro da mesma operação; ordena por `quantidade` desc e depois por `chave`; chave vazia vira `"Não informado"`; aplica `limite` no final.
- `formatarMoeda`/`formatarNumero`: `Intl.NumberFormat("pt-BR")`, tratando valores não finitos como `0`.
- `formatarDataHora`: `""` para nulo/inválido; "Atualizado às HH:MM" se for hoje, senão "Atualizado em DD/MM às HH:MM".

- [ ] **Step 4: Rodar e confirmar verde**

Run: `npx vitest run src/__tests__/dashboard.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/types/index.ts src/utils/dashboard.ts src/__tests__/dashboard.spec.ts
git commit -m "Adiciona tipos e utilitarios de filtros e indicadores do dashboard"
```

---

### Task 2: Agregação do mapa por município

**Files:**
- Create: `src/utils/mapaOperacoes.ts`
- Test: `src/__tests__/mapaOperacoes.spec.ts`

**Interfaces:**
- Consumes: `Operacao`; `municipiosDaOperacao` de `src/utils/dashboard.ts`.
- Produces:
  - `DadosMunicipioMapa { chave: string; count: number; efetivo: number; nomes: string[] }`
  - `agregarPorMunicipio(operacoes: Operacao[], resolverChave: (nome: string) => string | undefined): Record<string, DadosMunicipioMapa>`
  - `calcularRaio(count: number): number` → `count > 0 ? Math.min(6 + count * 2, 20) : 5`

- [ ] **Step 1: Escrever os testes falhando**

```ts
// src/__tests__/mapaOperacoes.spec.ts
import { describe, expect, it } from "vitest";

import type { Operacao } from "@/types";
import { agregarPorMunicipio, calcularRaio } from "@/utils/mapaOperacoes";

function criarOperacao(overrides: Partial<Operacao> = {}): Operacao {
  return {
    id: "op-1",
    diaInicio: "2026-03-10",
    totalDias: 5,
    organizacaoPolicialMilitar: "1º BPM",
    municipio: "Porto Velho",
    empregoPoliciciamento: "APOIO POLICIAL",
    nomeOperacaoApoio: "Operação Centro",
    area: "URBANA",
    orgaoDemandante: "PMRO",
    numeroSei: "SEI-001",
    qtdeEfetivo: 20,
    qtdeViaturas: 4,
    recursoFinanceiroEmpregado: 10000,
    valorGasto: 8000,
    codOperacaoSiseg: "SISEG-1",
    comandoRegional: "CRP 1",
    crp: "CRP 1",
    status: "aprovado",
    createdAt: "2026-03-01T00:00:00.000Z",
    updatedAt: "2026-03-01T00:00:00.000Z",
    createdBy: "teste",
    updatedBy: "teste",
    ...overrides,
  };
}

const resolver = (nome: string) =>
  nome === "Porto Velho" || nome === "Ji-Paraná" ? nome : undefined;

describe("mapaOperacoes", () => {
  it("soma a operação em cada município citado", () => {
    const dados = agregarPorMunicipio(
      [criarOperacao({ municipio: "Porto Velho, Ji-Paraná" }), criarOperacao({ id: "op-2" })],
      resolver,
    );
    expect(dados["Porto Velho"]).toMatchObject({ count: 2, efetivo: 40 });
    expect(dados["Ji-Paraná"]).toMatchObject({ count: 1, efetivo: 20 });
  });

  it("ignora município sem coordenada", () => {
    const dados = agregarPorMunicipio([criarOperacao({ municipio: "Cidade Inexistente" })], resolver);
    expect(dados).toEqual({});
  });

  it("não repete o nome da operação no popup", () => {
    const dados = agregarPorMunicipio(
      [criarOperacao(), criarOperacao({ id: "op-2" })],
      resolver,
    );
    expect(dados["Porto Velho"].nomes).toEqual(["Operação Centro"]);
  });

  it("calcula o raio com padrão e limite", () => {
    expect(calcularRaio(0)).toBe(5);
    expect(calcularRaio(3)).toBe(12);
    expect(calcularRaio(50)).toBe(20);
  });
});
```

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `npx vitest run src/__tests__/mapaOperacoes.spec.ts`
Expected: FAIL — módulo inexistente.

- [ ] **Step 3: Implementar `src/utils/mapaOperacoes.ts`**

`agregarPorMunicipio` percorre as operações, resolve cada município com `resolverChave`, ignora os não resolvidos, acumula `count` e `efetivo`, e guarda `nomeOperacaoApoio` uma única vez em `nomes`.

- [ ] **Step 4: Rodar e confirmar verde**

Run: `npx vitest run src/__tests__/mapaOperacoes.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/utils/mapaOperacoes.ts src/__tests__/mapaOperacoes.spec.ts
git commit -m "Agrega operacoes por municipio para o mapa"
```

---

### Task 3: Card de KPI e lista de ranking

**Files:**
- Create: `src/composables/useContagemAnimada.ts`
- Create: `src/components/dashboard/CartaoKpi.vue`
- Create: `src/components/dashboard/ListaRanking.vue`
- Modify: `src/assets/main.css`
- Test: `src/__tests__/dashboardComponentes.spec.ts`

**Interfaces:**
- Consumes: `formatarMoeda`, `formatarNumero` de `src/utils/dashboard.ts`; `ItemRanking` de `src/types/index.ts`.
- Produces:
  - `useContagemAnimada(alvo: () => number, duracaoMs?: number): Ref<number>` — retorna valor final imediatamente com `prefers-reduced-motion`.
  - `CartaoKpi` props: `rotulo: string`, `valor: number`, `formato?: "moeda" | "numero" | "percentual"`, `cor?: "azul" | "verde" | "roxo" | "ouro" | "ciano" | "rosa"`, `compacto?: boolean`, `progresso?: number`; slot `icone`.
  - `ListaRanking` props: `titulo: string`, `itens: ItemRanking[]`, `mostrarEfetivo?: boolean`, `clicavel?: boolean`, `vazio?: string`; emite `selecionar: [chave: string]`.

- [ ] **Step 1: Escrever os testes falhando**

```ts
// src/__tests__/dashboardComponentes.spec.ts
import { afterEach, describe, expect, it, vi } from "vitest";

import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import CartaoKpi from "@/components/dashboard/CartaoKpi.vue";
import ListaRanking from "@/components/dashboard/ListaRanking.vue";
import type { ItemRanking } from "@/types";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("CartaoKpi", () => {
  it("exibe o valor formatado em moeda", async () => {
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      cb(performance.now() + 5000);
      return 1;
    });
    const wrapper = mount(CartaoKpi, {
      props: { rotulo: "Recurso Empregado", valor: 1234.5, formato: "moeda", cor: "azul" },
    });
    await nextTick();
    expect(wrapper.text()).toContain("Recurso Empregado");
    expect(wrapper.text()).toContain("1.234,50");
  });

  it("exibe percentual com uma casa e barra de progresso", async () => {
    vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
      cb(performance.now() + 5000);
      return 1;
    });
    const wrapper = mount(CartaoKpi, {
      props: { rotulo: "Execução", valor: 66.67, formato: "percentual", progresso: 66.67 },
    });
    await nextTick();
    expect(wrapper.text()).toContain("66,7%");
    expect(wrapper.find('[data-progresso]').attributes("style")).toContain("66.67%");
  });
});

describe("ListaRanking", () => {
  const itens: ItemRanking[] = [
    { chave: "A", quantidade: 3, efetivo: 10, recursoEmpregado: 100, valorGasto: 50 },
    { chave: "B", quantidade: 1, efetivo: 4, recursoEmpregado: 20, valorGasto: 10 },
  ];

  it("renderiza os itens e emite a chave ao clicar", async () => {
    const wrapper = mount(ListaRanking, {
      props: { titulo: "Por tipo", itens, clicavel: true },
    });
    const linhas = wrapper.findAll("[data-item-ranking]");
    expect(linhas).toHaveLength(2);
    await linhas[0].trigger("click");
    expect(wrapper.emitted("selecionar")?.[0]).toEqual(["A"]);
  });

  it("mostra estado vazio", () => {
    const wrapper = mount(ListaRanking, { props: { titulo: "Por tipo", itens: [] } });
    expect(wrapper.text()).toContain("Sem dados");
  });
});
```

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `npx vitest run src/__tests__/dashboardComponentes.spec.ts`
Expected: FAIL — componentes/módulos inexistentes.

- [ ] **Step 3: Implementar o composable e os componentes**

- `useContagemAnimada`: `ref(alvo())` inicial, anima com `requestAnimationFrame` a partir de `performance.now()`; reinicia com `watch(alvo, ...)`; se `window.matchMedia?.("(prefers-reduced-motion: reduce)").matches`, define o valor final sem animar; cancela o frame no `onBeforeUnmount`.
- `CartaoKpi`: usa `useContagemAnimada(() => props.valor)`; formata conforme `formato`; `data-progresso` no div interno da barra com `style="width: X%"` quando `progresso` for informado; `compacto` reduz padding e tipografia; mapa de cores em objeto literal com classes Tailwind completas (`bg-(--color-pmro-blue)/10 text-(--color-pmro-blue)`, etc.).
- `ListaRanking`: largura de cada barra = `(quantidade / maximo) * 100`; `data-item-ranking` no elemento de cada item; se `clicavel`, usa `<button type="button">` e emite `selecionar`; senão usa `<div>`; exibe `efetivo` quando `mostrarEfetivo`; estado vazio com "Sem dados" + `vazio` opcional.
- Em `src/assets/main.css`, adicionar: keyframes `entrada-suave` com classe `.animar-entrada`, classe `.skeleton` com brilho animado e `@media (prefers-reduced-motion: reduce)` desligando as duas animações.

- [ ] **Step 4: Rodar e confirmar verde**

Run: `npx vitest run src/__tests__/dashboardComponentes.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/composables/useContagemAnimada.ts src/components/dashboard/CartaoKpi.vue src/components/dashboard/ListaRanking.vue src/assets/main.css src/__tests__/dashboardComponentes.spec.ts
git commit -m "Cria cards de KPI e lista de ranking do dashboard"
```

---

### Task 4: Gráficos SVG de rosca e linha mensal

**Files:**
- Create: `src/components/dashboard/GraficoRosca.vue`
- Create: `src/components/dashboard/GraficoLinhaMensal.vue`
- Test: `src/__tests__/graficosDashboard.spec.ts`

**Interfaces:**
- Consumes: `formatarNumero` de `src/utils/dashboard.ts`.
- Produces:
  - `GraficoRosca` props: `segmentos: { rotulo: string; valor: number; cor: string }[]`, `titulo?: string`.
  - `GraficoLinhaMensal` props: `dados: { mes: string; total: number }[]`, `titulo?: string`.

- [ ] **Step 1: Escrever os testes falhando**

```ts
// src/__tests__/graficosDashboard.spec.ts
import { describe, expect, it } from "vitest";

import { mount } from "@vue/test-utils";
import GraficoLinhaMensal from "@/components/dashboard/GraficoLinhaMensal.vue";
import GraficoRosca from "@/components/dashboard/GraficoRosca.vue";

const MESES = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

describe("GraficoRosca", () => {
  it("renderiza percentuais e total", () => {
    const wrapper = mount(GraficoRosca, {
      props: {
        segmentos: [
          { rotulo: "Urbana", valor: 3, cor: "var(--color-pmro-blue)" },
          { rotulo: "Rural", valor: 1, cor: "var(--color-success)" },
        ],
      },
    });
    expect(wrapper.text()).toContain("75%");
    expect(wrapper.text()).toContain("25%");
    expect(wrapper.text()).toContain("Urbana");
  });

  it("mostra estado vazio sem valores", () => {
    const wrapper = mount(GraficoRosca, {
      props: { segmentos: [{ rotulo: "Urbana", valor: 0, cor: "var(--color-pmro-blue)" }] },
    });
    expect(wrapper.text()).toContain("Sem dados");
  });
});

describe("GraficoLinhaMensal", () => {
  it("desenha um ponto por mês com o valor no title", () => {
    const dados = MESES.map((mes, i) => ({ mes, total: i === 2 ? 4 : 0 }));
    const wrapper = mount(GraficoLinhaMensal, { props: { dados } });
    const pontos = wrapper.findAll("circle");
    expect(pontos).toHaveLength(12);
    expect(pontos[2].find("title").text()).toBe("Março: 4");
  });

  it("mostra estado vazio quando todos os meses são zero", () => {
    const wrapper = mount(GraficoLinhaMensal, {
      props: { dados: MESES.map((mes) => ({ mes, total: 0 })) },
    });
    expect(wrapper.text()).toContain("Sem dados");
  });
});
```

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `npx vitest run src/__tests__/graficosDashboard.spec.ts`
Expected: FAIL — componentes inexistentes.

- [ ] **Step 3: Implementar os dois gráficos**

- `GraficoRosca`: `total = soma`; percentual de cada segmento arredondado para inteiro; SVG `viewBox="0 0 42 42"` com círculos `r=15.9155`, `stroke-dasharray="{percentual} {100 - percentual}"`, `stroke-dashoffset` acumulado, `transform="rotate(-90 21 21)"`; legenda com rótulo, quantidade e percentual; total no centro; se `total === 0`, mostra "Sem dados".
- `GraficoLinhaMensal`: SVG `viewBox="0 0 640 220"` com margens; `maximo = max(total, 1)`; área fechada + `polyline` + um `<circle>` por mês com `<title>{mes}: {total}</title>`; rótulos de mês abreviados no eixo X; se todos os totais forem zero, "Sem dados".
- Ambos usam apenas cores via prop/tokens e `aria-label` descritivo no `<svg>`.

- [ ] **Step 4: Rodar e confirmar verde**

Run: `npx vitest run src/__tests__/graficosDashboard.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/dashboard/GraficoRosca.vue src/components/dashboard/GraficoLinhaMensal.vue src/__tests__/graficosDashboard.spec.ts
git commit -m "Adiciona graficos SVG de rosca e evolucao mensal"
```

---

### Task 5: Barra de filtros globais

**Files:**
- Create: `src/components/dashboard/BarraFiltros.vue`
- Test: `src/__tests__/BarraFiltros.spec.ts`

**Interfaces:**
- Consumes: `FiltrosDashboard`, `FILTROS_VAZIOS` e `formatarNumero` de `src/utils/dashboard.ts`.
- Produces:
  - Props: `filtros: FiltrosDashboard`, `anos: number[]`, `crps: string[]`, `municipios: string[]`, `areas: string[]`, `totalResultados: number`, `carregando?: boolean`.
  - Emite `update:filtros: [FiltrosDashboard]`.
  - Elementos com `data-filtro="ano|crp|municipio|area"`, `data-busca`, `data-chip="crp|municipio|area|busca"` e `data-acao="limpar"`.

- [ ] **Step 1: Escrever os testes falhando**

```ts
// src/__tests__/BarraFiltros.spec.ts
import { describe, expect, it } from "vitest";

import { mount } from "@vue/test-utils";
import BarraFiltros from "@/components/dashboard/BarraFiltros.vue";
import { FILTROS_VAZIOS } from "@/utils/dashboard";

const base = { ...FILTROS_VAZIOS, ano: 2026, crp: "CRP 1", busca: "centro" };

function montar(overrides: Record<string, unknown> = {}) {
  return mount(BarraFiltros, {
    props: {
      filtros: base,
      anos: [2026, 2025],
      crps: ["CRP 1", "CRP 2"],
      municipios: ["Porto Velho", "Cacoal"],
      areas: ["URBANA", "RURAL"],
      totalResultados: 2,
      ...overrides,
    },
  });
}

describe("BarraFiltros", () => {
  it("emite o filtro alterado preservando os demais", async () => {
    const wrapper = montar();
    await wrapper.find('[data-filtro="municipio"]').setValue("Cacoal");
    expect(wrapper.emitted("update:filtros")?.[0]?.[0]).toMatchObject({
      municipio: "Cacoal",
      ano: 2026,
      crp: "CRP 1",
    });
  });

  it("remove um filtro pelo chip", async () => {
    const wrapper = montar();
    await wrapper.find('[data-chip="crp"]').trigger("click");
    expect(wrapper.emitted("update:filtros")?.[0]?.[0]).toMatchObject({ crp: "", busca: "centro" });
  });

  it("limpa os filtros mantendo o ano selecionado", async () => {
    const wrapper = montar();
    await wrapper.find('[data-acao="limpar"]').trigger("click");
    expect(wrapper.emitted("update:filtros")?.[0]?.[0]).toEqual({ ...FILTROS_VAZIOS, ano: 2026 });
  });

  it("mostra a contagem de resultados", () => {
    const wrapper = montar({ totalResultados: 7 });
    expect(wrapper.text()).toContain("7 resultados");
  });
});
```

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `npx vitest run src/__tests__/BarraFiltros.spec.ts`
Expected: FAIL — componente inexistente.

- [ ] **Step 3: Implementar `BarraFiltros.vue`**

- Selects de ano (`Todos os anos` + `anos`), CRP, município e área, com "Todos"/"Todas" como opção vazia.
- Input de busca com `data-busca` e botão de limpar.
- `alterar(campo, valor)` emite `{ ...props.filtros, [campo]: valor }`.
- Chips apenas para `crp`, `municipio`, `area` e `busca`; clicar remove (valor `""`).
- "Limpar filtros" emite `{ ...FILTROS_VAZIOS, ano: props.filtros.ano }`.
- Layout responsivo em `flex flex-wrap gap-3` dentro de um `.card`; usa `carregando` para `aria-busy` e desabilitar selects.

- [ ] **Step 4: Rodar e confirmar verde**

Run: `npx vitest run src/__tests__/BarraFiltros.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/dashboard/BarraFiltros.vue src/__tests__/BarraFiltros.spec.ts
git commit -m "Adiciona barra de filtros globais do dashboard"
```

---

### Task 6: Mapa com tela cheia, tema e popups seguros

**Files:**
- Create: `src/components/dashboard/MapaOperacoes.vue`
- Test: `src/__tests__/MapaOperacoes.spec.ts`

**Interfaces:**
- Consumes: `Operacao`; `coordenadasMunicipiosRO` e `encontrarChaveMunicipio` de `src/utils/coordenadas.ts`; `agregarPorMunicipio`, `calcularRaio` de `src/utils/mapaOperacoes.ts`; `escaparHtml`, `normalizarTexto` de `src/utils/dashboard.ts`.
- Produces:
  - Props: `operacoes: Operacao[]`, `municipioFiltrado?: string`.
  - Emite `filtrar-municipio: [municipio: string]`.
  - Botões `data-acao="expandir|fechar|recentrar|ajustar"`; overlay com `role="dialog"` e `aria-modal="true"` quando expandido.

- [ ] **Step 1: Escrever os testes falhando**

```ts
// src/__tests__/MapaOperacoes.spec.ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import type { Operacao } from "@/types";
import MapaOperacoes from "@/components/dashboard/MapaOperacoes.vue";

const leaflet = vi.hoisted(() => ({
  invalidar: vi.fn(),
  setUrl: vi.fn(),
  tileUrls: [] as string[],
  popups: [] as string[],
}));

vi.mock("leaflet", () => {
  const camada = () => {
    const l: Record<string, unknown> = {};
    l.addTo = () => l;
    l.on = () => l;
    l.bindTooltip = () => l;
    l.bindPopup = (html: string) => {
      leaflet.popups.push(html);
      return l;
    };
    l.setUrl = leaflet.setUrl;
    return l;
  };
  const mapa: Record<string, unknown> = {
    setView: () => mapa,
    addLayer: vi.fn(),
    removeLayer: vi.fn(),
    eachLayer: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
    remove: vi.fn(),
    invalidateSize: leaflet.invalidar,
    fitBounds: () => mapa,
    closePopup: vi.fn(),
    getZoom: () => 7,
  };
  const L = {
    map: () => mapa,
    tileLayer: (url: string) => {
      leaflet.tileUrls.push(url);
      return camada();
    },
    circleMarker: () => camada(),
    control: { scale: () => ({ addTo: () => {} }) },
    latLngBounds: () => ({}),
    Icon: { Default: class { static mergeOptions() {} } },
  };
  return { default: L, ...L };
});

function criarOperacao(overrides: Partial<Operacao> = {}): Operacao {
  return {
    id: "op-1",
    diaInicio: "2026-03-10",
    totalDias: 5,
    organizacaoPolicialMilitar: "1º BPM",
    municipio: "Porto Velho",
    empregoPoliciciamento: "APOIO POLICIAL",
    nomeOperacaoApoio: "Operação Centro",
    area: "URBANA",
    orgaoDemandante: "PMRO",
    numeroSei: "SEI-001",
    qtdeEfetivo: 20,
    qtdeViaturas: 4,
    recursoFinanceiroEmpregado: 10000,
    valorGasto: 8000,
    codOperacaoSiseg: "SISEG-1",
    comandoRegional: "CRP 1",
    crp: "CRP 1",
    status: "aprovado",
    createdAt: "2026-03-01T00:00:00.000Z",
    updatedAt: "2026-03-01T00:00:00.000Z",
    createdBy: "teste",
    updatedBy: "teste",
    ...overrides,
  };
}

beforeEach(() => {
  leaflet.popups.length = 0;
  leaflet.tileUrls.length = 0;
  leaflet.invalidar.mockClear();
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    cb(0);
    return 1;
  });
});

afterEach(() => {
  document.documentElement.removeAttribute("data-theme");
  document.body.style.overflow = "";
  vi.unstubAllGlobals();
});

describe("MapaOperacoes", () => {
  it("entra em tela cheia, trava o scroll, redimensiona e fecha com Esc", async () => {
    const wrapper = mount(MapaOperacoes, { props: { operacoes: [] } });
    await flushPromises();

    await wrapper.find('[data-acao="expandir"]').trigger("click");
    await flushPromises();

    expect(wrapper.find('[role="dialog"]').exists()).toBe(true);
    expect(document.body.style.overflow).toBe("hidden");
    expect(leaflet.invalidar).toHaveBeenCalled();

    window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    await nextTick();

    expect(wrapper.find('[role="dialog"]').exists()).toBe(false);
    expect(document.body.style.overflow).toBe("");
    wrapper.unmount();
  });

  it("usa tiles escuros quando o tema é escuro", async () => {
    document.documentElement.setAttribute("data-theme", "dark");
    const wrapper = mount(MapaOperacoes, { props: { operacoes: [] } });
    await flushPromises();
    expect(leaflet.tileUrls.at(-1)).toContain("dark_all");
    wrapper.unmount();
  });

  it("escapa nomes da planilha nos popups", async () => {
    const wrapper = mount(MapaOperacoes, {
      props: {
        operacoes: [criarOperacao({ nomeOperacaoApoio: "<img src=x onerror=alert(1)>" })],
      },
    });
    await flushPromises();
    expect(leaflet.popups.join("")).not.toContain("<img");
    wrapper.unmount();
  });
});
```

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `npx vitest run src/__tests__/MapaOperacoes.spec.ts`
Expected: FAIL — componente inexistente.

- [ ] **Step 3: Implementar `MapaOperacoes.vue`**

- Inicialização direta em `onMounted` (sem `setInterval`/`setTimeout`): cria o mapa, a camada de tiles conforme `document.documentElement.getAttribute("data-theme")`, o controle de escala e desenha os marcadores.
- Tiles claros: OSM (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`); escuros: `https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png` com atribuição OSM + CARTO. `MutationObserver` em `document.documentElement` (`attributeFilter: ["data-theme"]`) troca via `setUrl`; em `tileerror` no tema escuro, volta para OSM uma vez.
- Marcadores: todos os municípios de `coordenadasMunicipiosRO`; cinza sem dados, azul com dados; raio por `calcularRaio`; o município filtrado recebe contorno dourado e raio maior; popup com dados escapados e botão `data-filtrar-municipio="..."` quando houver dados. Guardar as camadas criadas em um array e removê-las com `map.removeLayer` antes de cada redesenho.
- Delegação de clique no container para `[data-filtrar-municipio]` → emite `filtrar-municipio` e fecha o popup.
- Tela cheia: `expandido` interno; a raiz alterna `fixed inset-0 z-[100] rounded-none` (sem `card-hover`, para não herdar `transform`), com `flex flex-col`, mapa em `flex-1 min-h-0`; fora da tela cheia o mapa tem `height: 520px`.
- Ao abrir: salva e zera o `overflow` do `body`, foca o botão fechar. Ao fechar: restaura o overflow anterior e foca o botão expandir. Depois de qualquer alternância: `await nextTick()` + `requestAnimationFrame(() => map?.invalidateSize())`; também em `resize` da janela.
- `Esc` fecha quando expandido; `onBeforeUnmount` remove listeners, desconecta o observer, chama `map.remove()` e restaura o overflow.
- Botões "recentrar" (`setView([-11, -62.5], 7)`) e "ajustar" (`fitBounds` dos municípios com dados; sem dados, usa todos os de RO).
- Assistente: barra com título, contagem do recorte e ações; legenda de raio/cores abaixo do mapa.
- Mover para este componente a regra global `.leaflet-container { z-index: 0; }` que hoje está no `<style>` de `DashboardView.vue`, junto com ajustes de popup/tooltip do Leaflet.

- [ ] **Step 4: Rodar e confirmar verde**

Run: `npx vitest run src/__tests__/MapaOperacoes.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/dashboard/MapaOperacoes.vue src/__tests__/MapaOperacoes.spec.ts
git commit -m "Extrai mapa de operacoes com tela cheia e tema"
```

---

### Task 7: Reformular o Dashboard e marcar atualização

**Files:**
- Modify: `src/views/DashboardView.vue`
- Modify: `src/stores/operacao.ts`
- Modify: `src/App.vue`
- Test: `src/__tests__/DashboardView.spec.ts`
- Test: `src/__tests__/storeOperacao.spec.ts`

**Interfaces:**
- Consumes: tudo produzido nas Tasks 1–6; `store.operacoesReais`, `store.loading`, `store.ultimaAtualizacao`, `store.marcarAtualizacao()`.
- Produces:
  - Store: `ultimaAtualizacao: Ref<string | null>`, `marcarAtualizacao(data?: Date): void` (persiste em `cpo_ultima_atualizacao`).
  - `DashboardView` sem código de Leaflet e sem cálculos inline; usa `filtros` local, `dadosFiltrados`, `indicadores`, opções derivadas e os componentes novos.

- [ ] **Step 1: Escrever os testes falhando**

```ts
// src/__tests__/storeOperacao.spec.ts
import { beforeEach, describe, expect, it } from "vitest";

import { createPinia, setActivePinia } from "pinia";
import { useOperacaoStore } from "@/stores/operacao";

beforeEach(() => {
  localStorage.clear();
  setActivePinia(createPinia());
});

describe("ultimaAtualizacao", () => {
  it("guarda a data em memória e no localStorage", () => {
    const store = useOperacaoStore();
    store.marcarAtualizacao(new Date("2026-12-09T14:30:00.000Z"));
    expect(store.ultimaAtualizacao).toBe("2026-12-09T14:30:00.000Z");
    expect(localStorage.getItem("cpo_ultima_atualizacao")).toBe("2026-12-09T14:30:00.000Z");
  });
});
```

```ts
// src/__tests__/DashboardView.spec.ts
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { mount } from "@vue/test-utils";
import { createPinia } from "pinia";
import { nextTick } from "vue";
import type { Operacao } from "@/types";
import DashboardView from "@/views/DashboardView.vue";
import { useOperacaoStore } from "@/stores/operacao";

vi.mock("@/components/dashboard/MapaOperacoes.vue", () => ({
  default: {
    name: "MapaOperacoes",
    props: ["operacoes", "municipioFiltrado"],
    template: '<div data-test="mapa">{{ operacoes.length }}</div>',
  },
}));

const ANO = new Date().getFullYear();

function criarOperacao(overrides: Partial<Operacao> = {}): Operacao {
  return {
    id: "op-1",
    diaInicio: `${ANO}-03-10`,
    totalDias: 5,
    organizacaoPolicialMilitar: "1º BPM",
    municipio: "Porto Velho",
    empregoPoliciciamento: "APOIO POLICIAL",
    nomeOperacaoApoio: "Operação Centro",
    area: "URBANA",
    orgaoDemandante: "PMRO",
    numeroSei: "SEI-001",
    qtdeEfetivo: 20,
    qtdeViaturas: 4,
    recursoFinanceiroEmpregado: 10000,
    valorGasto: 8000,
    codOperacaoSiseg: "SISEG-1",
    comandoRegional: "CRP 1",
    crp: "CRP 1",
    status: "aprovado",
    createdAt: "2026-03-01T00:00:00.000Z",
    updatedAt: "2026-03-01T00:00:00.000Z",
    createdBy: "teste",
    updatedBy: "teste",
    ...overrides,
  };
}

beforeEach(() => {
  localStorage.clear();
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => {
    cb(performance.now() + 5000);
    return 1;
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("DashboardView", () => {
  it("mostra KPIs do ano corrente e passa o recorte para o mapa", () => {
    const pinia = createPinia();
    const store = useOperacaoStore(pinia);
    store.operacoes = [
      criarOperacao(),
      criarOperacao({ id: "op-2", diaInicio: `${ANO - 1}-05-20`, valorGasto: 5000 }),
    ];

    const wrapper = mount(DashboardView, { global: { plugins: [pinia] } });

    expect(wrapper.text()).toContain(`Dashboard Estratégico`);
    expect(wrapper.text()).toContain(String(ANO));
    expect(wrapper.text()).toContain("80%");
    expect(wrapper.find('[data-test="mapa"]').text()).toBe("1");
  });

  it("recalcula o dashboard ao trocar o ano", async () => {
    const pinia = createPinia();
    const store = useOperacaoStore(pinia);
    store.operacoes = [
      criarOperacao(),
      criarOperacao({
        id: "op-2",
        diaInicio: `${ANO - 1}-05-20`,
        recursoFinanceiroEmpregado: 7000,
        valorGasto: 5000,
      }),
    ];

    const wrapper = mount(DashboardView, { global: { plugins: [pinia] } });
    await wrapper.find('[data-filtro="ano"]').setValue(String(ANO - 1));
    await nextTick();

    expect(wrapper.find('[data-test="mapa"]').text()).toBe("1");
    expect(wrapper.text()).toContain("71,4%");
  });
});
```

- [ ] **Step 2: Rodar e confirmar a falha**

Run: `npx vitest run src/__tests__/storeOperacao.spec.ts src/__tests__/DashboardView.spec.ts`
Expected: FAIL — `marcarAtualizacao`/`ultimaAtualizacao` inexistentes e dashboard ainda no formato antigo.

- [ ] **Step 3: Implementar store, App e a nova view**

- `src/stores/operacao.ts`: constante `UPDATED_KEY = "cpo_ultima_atualizacao"`, `const ultimaAtualizacao = ref<string | null>(localStorage.getItem(UPDATED_KEY))`, action `marcarAtualizacao(data = new Date())`; exportar ambas no retorno do store.
- `src/App.vue`: dentro do `if (apiUrl)`, `store.loading = true` antes do `try` e `store.loading = false` no `finally`; após `store.importarDados(...)`, chamar `store.marcarAtualizacao()`.
- `src/views/DashboardView.vue`:
  - Remover imports/computeds de Leaflet e os cálculos inline; manter apenas `ThemeToggle`, o bloco de usuário/perfil do cabeçalho atual e os dados do store.
  - `filtros = ref<FiltrosDashboard>({ ...FILTROS_VAZIOS, ano: new Date().getFullYear() })`.
  - Opções: `anosDisponiveis`, `crpsDisponiveis`, `municipiosDisponiveis`, `areasDisponiveis` sobre `store.operacoesReais`.
  - `dadosFiltrados = computed(() => filtrarOperacoes(store.operacoesReais, filtros.value))`; `indicadores = computed(() => calcularIndicadores(dadosFiltrados.value))`.
  - Derivados: `porMes = agruparPorMes(dadosFiltrados)`, `porTipo = agruparPorChave(...op.empregoPoliciciamento, 10)`, `porCrp = agruparPorChave(...comandoRegional || crp, 10)`, `porOrgao = agruparPorChave(...orgaoDemandante, 10)`, `topMunicipios = topMunicipios(dadosFiltrados, 5)`.
  - `aplicarMunicipio(municipio)` atualiza o filtro de município; `limparFiltros()` repete o comportamento da barra.
  - Cabeçalho: título com o ano (`Todos os anos` quando `null`), contagem de operações e `formatarDataHora(store.ultimaAtualizacao)` quando existir.
  - Skeleton (`.skeleton` + `aria-busy`) quando `store.loading && store.operacoesReais.length === 0`; estado vazio com "Nenhuma operação encontrada" e botão de limpar quando `dadosFiltrados.length === 0` e não está carregando.
  - Layout: KPIs primários (Recurso Empregado, Valor Gasto, Execução com `progresso`, Efetivo), KPIs compactos (Operações, Viaturas, Municípios, Órgãos, Custo/Efetivo, Custo/Dia), mapa em `lg:col-span-8` + Top 5 municípios em `lg:col-span-4` (`clicavel`, `mostrar-efetivo`, `@selecionar="aplicarMunicipio"`), rosca Urbana×Rural (`Urbana`/`Rural` com cores dos tokens) em `lg:col-span-4` + linha mensal em `lg:col-span-8`, e três `ListaRanking` (tipo, CRP, órgão). Reaproveitar os SVGs de ícone já existentes no dashboard atual no slot `icone`.
  - `MapaOperacoes` recebe `:operacoes="dadosFiltrados"`, `:municipio-filtrado="filtros.municipio"` e `@filtrar-municipio="aplicarMunicipio"`.

- [ ] **Step 4: Rodar e confirmar verde**

Run: `npx vitest run src/__tests__/storeOperacao.spec.ts src/__tests__/DashboardView.spec.ts`
Expected: PASS.

- [ ] **Step 5: Validação completa**

Run: `npx vitest run`
Expected: todos os arquivos de teste passando.

Run: `npm run type-check`
Expected: sem erros.

Run: `npm run build-only`
Expected: build concluído.

- [ ] **Step 6: Verificação manual no navegador**

Run: `npm run dev`
Expected:
- Dashboard abre com o ano corrente e a contagem correta.
- Expandir o mapa cobre a sidebar; `Esc` fecha; zoom/pan continuam funcionando após abrir e fechar.
- Alternar o tema troca os tiles do mapa sem recriá-lo.
- Filtrar por CRP/município/área/busca atualiza KPIs, mapa, rosca, linha e rankings.
- Abrir uma operação com dois municípios e conferir que ela aparece nos dois no ranking de municípios.

- [ ] **Step 7: Commit**

```bash
git add src/views/DashboardView.vue src/stores/operacao.ts src/App.vue src/__tests__/DashboardView.spec.ts src/__tests__/storeOperacao.spec.ts
git commit -m "Reformula dashboard com filtros, bento e execucao orcamentaria"
```
