# Mapa com Contornos Municipais — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Adicionar a divisão territorial oficial dos municípios de Rondônia ao mapa do dashboard e manter o mapa sempre claro.

**Architecture:** A malha municipal do IBGE (52 polígonos) é baixada uma vez por script e embutida como JSON. O componente `MapaOperacoes.vue` desenha os polígonos em um pane próprio, usa preenchimento proporcional ao volume de operações e mantém círculos apenas para as localidades que não são sedes municipais (distritos usados na planilha). Os tiles passam a ser sempre do OpenStreetMap, sem alternância por tema.

**Tech Stack:** Vue 3, TypeScript, Leaflet 1.9.4, Vitest, IBGE (malha GeoJSON e nomes dos municípios).

**Spec:** `docs/superpowers/specs/2026-12-09-mapa-contornos.md`

## Global Constraints

- Sem novas dependências: usar o Leaflet já instalado e `L.geoJSON`.
- Mapa sempre claro com tiles do OpenStreetMap; nenhuma chave de API.
- Dados de operações vêm exclusivamente de `store.operacoesReais` via props.
- Nenhum `v-html`; popups e tooltips montados com `escaparHtml`.
- Textos em pt-BR.
- Divisões por zero, `NaN` e `Infinity` nunca podem virar opacidade inválida.
- A malha embutida tem exatamente 52 municípios de RO e fica em `src/assets/municipios-ro.json`.
- Validação final: `npx vitest run`, `npm run type-check`, `npm run build-only`.

## Review Focus

- Nome do IBGE (`Espigão D'Oeste`, `Presidente Médici`) deve resolver para a mesma chave da planilha (`Espigão d'Oeste`, `Presidente Medici`) ao destacar e filtrar.
- Localidades da planilha que não são sedes municipais (`Izidolândia`, `Jaci-Paraná`) precisam continuar representadas.
- Município vazio ou desconhecido não pode quebrar os polígonos, popups ou tooltips.
- Nome malicioso de operação ou município não pode injetar HTML em popup ou tooltip.
- `maxCount` zero, `NaN` ou `Infinity` não pode produzir opacidade `NaN`/`Infinity`.

## Pre-flight

- [ ] **Commit the spec and this plan**

```bash
git add docs/superpowers/specs/2026-12-09-mapa-contornos.md docs/superpowers/plans/2026-12-09-mapa-contornos.md
git commit -m "Documenta mapa com contornos municipais"
```

---

### Task 1: Malha municipal do IBGE embutida

**Files:**
- Create: `scripts/gerar-malha-ro.mjs`
- Create: `src/assets/municipios-ro.json` (gerado pelo script)
- Create: `src/__tests__/malhaMunicipios.spec.ts`
- Modify: `package.json`

**Interfaces:**
- Produces: JSON no formato GeoJSON `FeatureCollection` com 52 features; cada feature tem `properties: { codigo: string; nome: string }` e `geometry` do tipo `Polygon` com coordenadas `[longitude, latitude]`.

- [ ] **Step 1: Write the failing test**

```ts
// src/__tests__/malhaMunicipios.spec.ts
import { describe, expect, it } from "vitest";

import malha from "@/assets/municipios-ro.json";

describe("malha municipal de Rondônia", () => {
  it("contém os 52 municípios com nome, código e geometria", () => {
    expect(malha.type).toBe("FeatureCollection");
    expect(malha.features).toHaveLength(52);

    const nomes = malha.features.map((feature) => feature.properties.nome);
    expect(new Set(nomes).size).toBe(52);
    expect(nomes).toContain("Porto Velho");
    expect(nomes).toContain("Espigão D'Oeste");

    expect(
      malha.features.every(
        (feature) => feature.geometry.coordinates.length > 0,
      ),
    ).toBe(true);
    expect(
      malha.features.every((feature) =>
        /^\d{7}$/.test(feature.properties.codigo),
      ),
    ).toBe(true);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/malhaMunicipios.spec.ts`
Expected: FAIL com erro de módulo não encontrado para `@/assets/municipios-ro.json`.

- [ ] **Step 3: Create the generator script and generate the asset**

```js
// scripts/gerar-malha-ro.mjs
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const URL_MALHA =
  "https://servicodados.ibge.gov.br/api/v3/malhas/estados/11?formato=application/vnd.geo+json&qualidade=minima&intrarregiao=municipio";
const URL_NOMES =
  "https://servicodados.ibge.gov.br/api/v1/localidades/estados/11/municipios";

const baixar = async (url) => {
  const resposta = await fetch(url);
  if (!resposta.ok) throw new Error(`${url}: HTTP ${resposta.status}`);
  return resposta.json();
};

const [malha, municipios] = await Promise.all([
  baixar(URL_MALHA),
  baixar(URL_NOMES),
]);

const nomePorCodigo = new Map(
  municipios.map((municipio) => [String(municipio.id), municipio.nome]),
);

const features = malha.features.map((feature) => {
  const codigo = String(feature.properties.codarea);
  return {
    type: "Feature",
    properties: {
      codigo,
      nome: nomePorCodigo.get(codigo) ?? codigo,
    },
    geometry: feature.geometry,
  };
});

const destino = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../src/assets/municipios-ro.json",
);
await mkdir(dirname(destino), { recursive: true });
await writeFile(
  destino,
  `${JSON.stringify({ type: "FeatureCollection", features })}\n`,
);
console.log(`Malha de RO gerada: ${features.length} municípios`);
```

Adicione o script ao `package.json`:

```json
"gerar-malha": "node scripts/gerar-malha-ro.mjs"
```

Run: `npm run gerar-malha`
Expected: `Malha de RO gerada: 52 municípios`

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/malhaMunicipios.spec.ts`
Expected: PASS (1 teste).

- [ ] **Step 5: Commit**

```bash
git add scripts/gerar-malha-ro.mjs src/assets/municipios-ro.json src/__tests__/malhaMunicipios.spec.ts package.json
git commit -m "Adiciona malha municipal de Rondonia ao mapa"
```

---

### Task 2: Mapa sempre claro

**Files:**
- Modify: `src/components/dashboard/MapaOperacoes.vue:28-36,45-55,72-76,150-191,254-283`
- Test: `src/__tests__/MapaOperacoes.spec.ts:119-128`

**Interfaces:**
- Produces: constante `TILES` com a URL do OpenStreetMap e `ATRIBUICAO` com o crédito do OSM; o componente não lê mais `data-theme`.

- [ ] **Step 1: Replace the dark-tile test with a failing always-light test**

```ts
it("usa sempre tiles claros, mesmo no tema escuro", async () => {
  document.documentElement.setAttribute("data-theme", "dark");
  const wrapper = mount(MapaOperacoes, { props: { operacoes: [] } });
  await flushPromises();

  const url = leaflet.tileUrls[leaflet.tileUrls.length - 1] ?? "";
  expect(url).toContain("tile.openstreetmap.org");
  expect(url).not.toContain("cartocdn");
  expect(url).not.toContain("arcgisonline");
  expect(leaflet.setUrl).not.toHaveBeenCalled();
  wrapper.unmount();
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run src/__tests__/MapaOperacoes.spec.ts`
Expected: FAIL porque o tema escuro ainda usa `World_Dark_Gray_Base` e `setUrl` é chamado pelo `MutationObserver`.

- [ ] **Step 3: Simplify the component to always use OSM**

Em `MapaOperacoes.vue`:

- Mantenha apenas:

```ts
const TILES = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATRIBUICAO =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
```

- Remova `TILES_ESCURO`, `ATRIBUICAO_ESCURA`, `MAX_ZOOM_CLARO`, `MAX_ZOOM_ESCURO`, `temaEscuro`, `temaEscuroAtual`, `fallbackTilesUsado`, `observadorTema`, `urlTilesAtual`, `atribuicaoAtual`, `maxZoomAtual` e `aplicarTemaNasTiles`.
- Em `criarMapa`, crie a camada com `L.tileLayer(TILES, { attribution: ATRIBUICAO, maxZoom: 19 })` e remova o listener `tileerror` e a chamada `map.setMaxZoom`.
- Remova a criação/observação do `MutationObserver` em `onMounted` e a desconexão em `onBeforeUnmount`.
- Mantenha `camadaTiles.on("load", redimensionar)`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run src/__tests__/MapaOperacoes.spec.ts`
Expected: PASS (3 testes; o nome do teste de tiles mudou).

- [ ] **Step 5: Commit**

```bash
git add src/components/dashboard/MapaOperacoes.vue src/__tests__/MapaOperacoes.spec.ts
git commit -m "Mantem o mapa sempre no tema claro"
```

---

### Task 3: Cálculo puro de intensidade e estilo dos contornos

**Files:**
- Modify: `src/utils/mapaOperacoes.ts`
- Test: `src/__tests__/agregacaoMapa.spec.ts`

**Interfaces:**
- Produces:
  - `calcularIntensidade(count: number, maxCount: number): number` — retorna `0` sem operações e valores entre `0.1` e `0.35` com operações.
  - `estiloContorno(count: number, maxCount: number, destaque: boolean): EstiloContorno`.
  - `interface EstiloContorno { fillColor: string; fillOpacity: number; color: string; weight: number }`.
  - Cores: `#1e3a5f` (com operações), `#cbd5e1` (sem operações), `#d4a017` (destaque), borda branca `#ffffff`.

- [ ] **Step 1: Write the failing tests**

```ts
// adicionar em src/__tests__/agregacaoMapa.spec.ts
import {
  calcularIntensidade,
  estiloContorno,
} from "@/utils/mapaOperacoes";

describe("estilo dos contornos municipais", () => {
  it("calcula intensidade entre 10% e 35%", () => {
    expect(calcularIntensidade(0, 10)).toBe(0);
    expect(calcularIntensidade(10, 10)).toBe(0.35);
    expect(calcularIntensidade(5, 10)).toBe(0.23);
  });

  it("protege contra contagens inválidas", () => {
    expect(calcularIntensidade(Number.NaN, 10)).toBe(0);
    expect(calcularIntensidade(5, 0)).toBe(0.35);
    expect(calcularIntensidade(5, Number.POSITIVE_INFINITY)).toBe(0.35);
  });

  it("distingue sem operações, com operações e filtro ativo", () => {
    expect(estiloContorno(0, 10, false)).toEqual({
      fillColor: "#cbd5e1",
      fillOpacity: 0.35,
      color: "#ffffff",
      weight: 1,
    });
    expect(estiloContorno(10, 10, false)).toMatchObject({
      fillColor: "#1e3a5f",
      fillOpacity: 0.35,
      color: "#ffffff",
    });
    expect(estiloContorno(10, 10, true)).toMatchObject({
      fillColor: "#d4a017",
      color: "#d4a017",
      weight: 3,
    });
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/__tests__/agregacaoMapa.spec.ts`
Expected: FAIL porque `calcularIntensidade` e `estiloContorno` não existem.

- [ ] **Step 3: Implement the helpers**

```ts
export interface EstiloContorno {
  fillColor: string;
  fillOpacity: number;
  color: string;
  weight: number;
}

export function calcularIntensidade(count: number, maxCount: number): number {
  const valor = Number.isFinite(count) && count > 0 ? count : 0;
  const maximo = Number.isFinite(maxCount) && maxCount > 0 ? maxCount : valor;
  if (valor === 0 || maximo === 0) return 0;

  return Math.round((0.1 + Math.min(valor / maximo, 1) * 0.25) * 100) / 100;
}

export function estiloContorno(
  count: number,
  maxCount: number,
  destaque: boolean,
): EstiloContorno {
  if (destaque) {
    return {
      fillColor: "#d4a017",
      fillOpacity:
        count > 0 ? Math.max(calcularIntensidade(count, maxCount), 0.28) : 0.22,
      color: "#d4a017",
      weight: 3,
    };
  }

  if (!Number.isFinite(count) || count <= 0) {
    return {
      fillColor: "#cbd5e1",
      fillOpacity: 0.35,
      color: "#ffffff",
      weight: 1,
    };
  }

  return {
    fillColor: "#1e3a5f",
    fillOpacity: calcularIntensidade(count, maxCount),
    color: "#ffffff",
    weight: 1,
  };
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/__tests__/agregacaoMapa.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/utils/mapaOperacoes.ts src/__tests__/agregacaoMapa.spec.ts
git commit -m "Calcula intensidade e estilo dos contornos do mapa"
```

---

### Task 4: Polígonos municipais com destaque, tooltip e popup

**Files:**
- Modify: `src/components/dashboard/MapaOperacoes.vue`
- Test: `src/__tests__/MapaOperacoes.spec.ts`

**Interfaces:**
- Consumes: `estiloContorno`, `calcularIntensidade` (Task 3); JSON `@/assets/municipios-ro.json` (Task 1).
- Produces: `camadaContornos: L.GeoJSON | null`, `camadasContorno: Map<string, L.Polygon>` e a pane `"municipios"` com `zIndex 350`.
- Produces: `montarTooltip(chave: string, count: number): string` com HTML escapado.

- [ ] **Step 1: Extend the Leaflet mock and add failing tests**

No topo de `MapaOperacoes.spec.ts`, acrescente aos registros hoisted:

```ts
tooltips: [] as string[],
circleArgs: [] as unknown[][],
geoJsonDados: null as null | {
  features: Array<{ properties: { nome: string }; geometry: unknown }>;
},
geoJsonOpcoes: null as null | {
  style?: (feature: unknown) => Record<string, unknown>;
  onEachFeature?: (feature: unknown, layer: unknown) => void;
  pane?: string;
},
fitBounds: vi.fn(),
```

No mock de Leaflet:

```ts
const camada = () => {
  const l: Record<string, unknown> = {};
  l.addTo = () => l;
  l.on = () => l;
  l.bindTooltip = (html: string) => {
    leaflet.tooltips.push(html);
    return l;
  };
  l.bindPopup = (html: string) => {
    leaflet.popups.push(html);
    return l;
  };
  l.setStyle = vi.fn();
  l.resetStyle = vi.fn();
  l.getBounds = () => ({});
  l.getLatLng = () => ({});
  return l;
};
```

No objeto `mapa`, adicione `createPane: () => ({ style: {} })` e faça o `fitBounds` registrar a chamada:

```ts
fitBounds: (...args: unknown[]) => {
  leaflet.fitBounds(...args);
  return mapa;
},
```

No objeto `L`, adicione:

```ts
geoJSON: (dados: typeof leaflet.geoJsonDados, opcoes: typeof leaflet.geoJsonOpcoes) => {
  leaflet.geoJsonDados = dados;
  leaflet.geoJsonOpcoes = opcoes;
  const grupo = camada();
  grupo.getBounds = () => ({});
  for (const feature of dados?.features ?? []) {
    const camadaFeature = camada();
    opcoes?.onEachFeature?.(feature, camadaFeature);
  }
  return grupo;
},
circleMarker: (...args: unknown[]) => {
  leaflet.circleArgs.push(args);
  return camada();
},
latLngBounds: () => {
  const limites = { extend: () => limites, isValid: () => true };
  return limites;
},
```

No `beforeEach`, limpe `tooltips`, `circleArgs`, `geoJsonDados`, `geoJsonOpcoes` e `fitBounds`. Adicione os testes:

```ts
it("desenha os 52 contornos municipais oficiais", async () => {
  const wrapper = mount(MapaOperacoes, { props: { operacoes: [] } });
  await flushPromises();

  expect(leaflet.geoJsonDados?.features).toHaveLength(52);
  expect(leaflet.geoJsonOpcoes?.pane).toBe("municipios");
  wrapper.unmount();
});

it("destaca o município filtrado mesmo com grafia diferente do IBGE", async () => {
  const wrapper = mount(MapaOperacoes, {
    props: {
      operacoes: [criarOperacao({ municipio: "Espigão do Oeste" })],
      municipioFiltrado: "Espigão d'Oeste",
    },
  });
  await flushPromises();

  const feature = leaflet.geoJsonDados?.features.find(
    (item) => item.properties.nome === "Espigão D'Oeste",
  );
  const estilo = leaflet.geoJsonOpcoes?.style?.(feature);
  expect(estilo).toMatchObject({ color: "#d4a017", weight: 3 });
  wrapper.unmount();
});

it("colore com azul os municípios com operações", async () => {
  const wrapper = mount(MapaOperacoes, {
    props: {
      operacoes: [
        criarOperacao({ id: "a", municipio: "Porto Velho" }),
        criarOperacao({ id: "b", municipio: "Porto Velho" }),
      ],
    },
  });
  await flushPromises();

  const feature = leaflet.geoJsonDados?.features.find(
    (item) => item.properties.nome === "Porto Velho",
  );
  const estilo = leaflet.geoJsonOpcoes?.style?.(feature);
  expect(estilo).toMatchObject({ fillColor: "#1e3a5f", fillOpacity: 0.35 });
  wrapper.unmount();
});

it("mostra nome e quantidade no tooltip do município", async () => {
  const wrapper = mount(MapaOperacoes, {
    props: {
      operacoes: [criarOperacao({ municipio: "Porto Velho" })],
    },
  });
  await flushPromises();

  const conteudo = leaflet.tooltips.join("");
  expect(conteudo).toContain("Porto Velho");
  expect(conteudo).toContain("1 operação");
  wrapper.unmount();
});

it("não quebra quando o município está vazio", async () => {
  const wrapper = mount(MapaOperacoes, {
    props: { operacoes: [criarOperacao({ municipio: "" })] },
  });
  await flushPromises();

  expect(leaflet.geoJsonDados?.features).toHaveLength(52);
  expect(leaflet.popups.length).toBeGreaterThan(0);
  wrapper.unmount();
});
```

No teste existente de escaping, reforce a asserção:

```ts
const html = leaflet.popups.join("");
expect(html).toContain("&lt;img");
expect(html).not.toContain("<img");
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/__tests__/MapaOperacoes.spec.ts`
Expected: FAIL porque o componente ainda não chama `L.geoJSON` nem cria a pane.

- [ ] **Step 3: Implement the contour layer**

Em `MapaOperacoes.vue`:

```ts
import type { FeatureCollection, Polygon } from "geojson";
import malhaMunicipiosRO from "@/assets/municipios-ro.json";
import { estiloContorno } from "@/utils/mapaOperacoes";

interface PropriedadesMunicipio {
  codigo: string;
  nome: string;
}

const malha = malhaMunicipiosRO as unknown as FeatureCollection<
  Polygon,
  PropriedadesMunicipio
>;

const municipiosOficiais = new Set(
  malha.features
    .map((feature) => encontrarChaveMunicipio(feature.properties.nome))
    .filter((chave): chave is string => Boolean(chave)),
);

let camadaContornos: L.GeoJSON | null = null;
const camadasContorno = new Map<string, L.Polygon>();
```

Adicione as funções:

```ts
const chaveDoFeature = (
  feature: { properties?: { nome?: string } } | undefined,
) => {
  const nome = feature?.properties?.nome ?? "";
  return encontrarChaveMunicipio(nome) ?? nome;
};

const chaveFiltrada = computed(() =>
  props.municipioFiltrado
    ? encontrarChaveMunicipio(props.municipioFiltrado)
    : undefined,
);

const estaDestacado = (chave: string) =>
  Boolean(props.municipioFiltrado) &&
  (chave === chaveFiltrada.value ||
    normalizarTexto(chave) === normalizarTexto(props.municipioFiltrado));

const maxOperacoes = computed(() =>
  Math.max(
    0,
    ...Object.values(dadosPorMunicipio.value)
      .filter((info) => municipiosOficiais.has(info.chave))
      .map((info) => info.count),
  ),
);

const montarTooltip = (chave: string, count: number) => {
  const nome = escaparHtml(chave);
  const detalhe =
    count > 0
      ? `${formatarNumero(count)} ${count === 1 ? "operação" : "operações"}`
      : "Sem operações";
  return `<b>${nome}</b><br><small>${detalhe}</small>`;
};

const desenharContornos = () => {
  if (!map) return;

  if (camadaContornos) {
    map.removeLayer(camadaContornos);
    camadaContornos = null;
  }
  camadasContorno.clear();

  camadaContornos = L.geoJSON(malha, {
    pane: "municipios",
    style: (feature) => {
      const chave = chaveDoFeature(feature);
      const info = dadosPorMunicipio.value[chave];
      return estiloContorno(
        info?.count ?? 0,
        maxOperacoes.value,
        estaDestacado(chave),
      );
    },
    onEachFeature: (feature, layer) => {
      const chave = chaveDoFeature(feature);
      const info = dadosPorMunicipio.value[chave];
      const poligono = layer as L.Polygon;

      camadasContorno.set(chave, poligono);
      poligono.bindPopup(montarPopup(chave));
      poligono.bindTooltip(montarTooltip(chave, info?.count ?? 0), {
        sticky: true,
      });
      poligono.on("mouseover", () =>
        poligono.setStyle({ weight: estaDestacado(chave) ? 4 : 2.5 }),
      );
      poligono.on("mouseout", () => camadaContornos?.resetStyle(poligono));
    },
  }).addTo(map);
};
```

Em `criarMapa`, antes de criar as tiles:

```ts
map.createPane("municipios").style.zIndex = "350";
```

Chame `desenharContornos()` ao final de `criarMapa` e nos dois `watch` existentes (junto de `desenharMarcadores`). Atualize a atribuição das tiles para incluir a malha:

```ts
const ATRIBUICAO =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> | Malha municipal: <a href="https://www.ibge.gov.br">IBGE</a>';
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/__tests__/MapaOperacoes.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/dashboard/MapaOperacoes.vue src/__tests__/MapaOperacoes.spec.ts
git commit -m "Desenha contornos municipais com destaque e tooltip"
```

---

### Task 5: Distritos, ajuste de zoom e legenda

**Files:**
- Modify: `src/components/dashboard/MapaOperacoes.vue`
- Test: `src/__tests__/MapaOperacoes.spec.ts`

**Interfaces:**
- Consumes: `municipiosOficiais`, `camadasContorno`, `estaDestacado` (Task 4).
- Produces: `desenharLocalidades()` substitui `desenharMarcadores()`; círculos apenas para chaves fora de `municipiosOficiais` com operações ou destaque.
- Produces: `ajustar()` enquadra polígonos com operações e círculos de distritos; fallback para a malha inteira.

- [ ] **Step 1: Write the failing tests**

Importe as coordenadas no teste:

```ts
import { coordenadasMunicipiosRO } from "@/utils/coordenadas";

const nomeDaCoordenada = (coordenada: unknown) => {
  if (!Array.isArray(coordenada)) return undefined;
  return Object.entries(coordenadasMunicipiosRO).find(
    ([, valor]) =>
      valor[0] === coordenada[0] && valor[1] === coordenada[1],
  )?.[0];
};
```

Use o mock `fitBounds` criado na Task 4 (já registrado no `beforeEach`). Depois:

```ts
it("mostra distritos com operações, mas não desenha as sedes como círculos", async () => {
  const wrapper = mount(MapaOperacoes, {
    props: {
      operacoes: [
        criarOperacao({ id: "a", municipio: "Izidolândia" }),
        criarOperacao({ id: "b", municipio: "Porto Velho" }),
      ],
    },
  });
  await flushPromises();

  const nomes = leaflet.circleArgs
    .map(([coordenada]) => nomeDaCoordenada(coordenada))
    .filter(Boolean);

  expect(nomes).toContain("Izidolândia");
  expect(nomes).not.toContain("Porto Velho");
  wrapper.unmount();
});

it("não desenha círculos quando não há operações", async () => {
  const wrapper = mount(MapaOperacoes, { props: { operacoes: [] } });
  await flushPromises();

  expect(leaflet.circleArgs).toHaveLength(0);
  wrapper.unmount();
});

it("ajusta o zoom pelos contornos com operações", async () => {
  const wrapper = mount(MapaOperacoes, {
    props: {
      operacoes: [criarOperacao({ municipio: "Porto Velho" })],
    },
  });
  await flushPromises();

  await wrapper.find('[data-acao="ajustar"]').trigger("click");
  expect(leaflet.fitBounds).toHaveBeenCalled();
  wrapper.unmount();
});

it("explica a intensidade do preenchimento na legenda", async () => {
  const wrapper = mount(MapaOperacoes, { props: { operacoes: [] } });
  await flushPromises();

  expect(wrapper.text()).toContain("Intensidade proporcional ao volume");
  wrapper.unmount();
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run src/__tests__/MapaOperacoes.spec.ts`
Expected: FAIL porque todas as 126 localidades ainda são desenhadas como círculos e a legenda ainda fala em tamanho do círculo.

- [ ] **Step 3: Implement districts, zoom and legend**

Renomeie `desenharMarcadores` para `desenharLocalidades` e troque o corpo por:

```ts
const desenharLocalidades = () => {
  if (!map) return;

  for (const camada of camadas) {
    map.removeLayer(camada);
  }
  camadas = [];

  for (const [localidade, coords] of Object.entries(
    coordenadasMunicipiosRO,
  )) {
    if (municipiosOficiais.has(localidade)) continue;

    const info = dadosPorMunicipio.value[localidade];
    const destaque = estaDestacado(localidade);
    if (!info && !destaque) continue;

    const raioBase = info ? calcularRaio(info.count) : 7;
    const camada = L.circleMarker(coords, {
      radius: destaque ? Math.max(raioBase, 9) : raioBase,
      fillColor: "#1e3a5f",
      color: destaque ? "#d4a017" : "#ffffff",
      weight: destaque ? 3 : 2,
      opacity: 1,
      fillOpacity: 0.85,
    })
      .addTo(map!)
      .bindPopup(montarPopup(localidade))
      .bindTooltip(montarTooltip(localidade, info?.count ?? 0), {
        direction: "top",
      });

    camadas.push(camada);
  }
};
```

Substitua o corpo de `ajustar` por:

```ts
const ajustar = () => {
  if (!map) return;

  const limites = L.latLngBounds([]);

  for (const [chave, camada] of camadasContorno) {
    const info = dadosPorMunicipio.value[chave];
    if ((info && info.count > 0) || estaDestacado(chave)) {
      limites.extend(camada.getBounds());
    }
  }

  for (const camada of camadas) {
    limites.extend(camada.getLatLng());
  }

  const alvo = limites.isValid()
    ? limites
    : camadaContornos?.getBounds();

  if (alvo) map.fitBounds(alvo, { padding: [28, 28] });
};
```

Troque as chamadas de `desenharMarcadores()` por `desenharLocalidades()` em `criarMapa` e nos `watch`. Atualize a legenda:

```html
<span class="inline-flex items-center gap-1.5">
  <span class="h-3 w-3 rounded-sm border border-white bg-[#cbd5e1]"></span>
  Sem operações
</span>
<span class="inline-flex items-center gap-1.5">
  <span class="h-3 w-3 rounded-sm bg-[#1e3a5f]"></span>
  Com operações
</span>
<span class="inline-flex items-center gap-1.5">
  <span class="h-3 w-3 rounded-sm border-2 border-(--color-pmro-gold) bg-transparent"></span>
  Filtro ativo
</span>
<span class="ml-auto">Intensidade proporcional ao volume</span>
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run src/__tests__/MapaOperacoes.spec.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/components/dashboard/MapaOperacoes.vue src/__tests__/MapaOperacoes.spec.ts
git commit -m "Mantem distritos no mapa e ajusta zoom e legenda"
```

---

### Task 6: Validação final e documentação

**Files:**
- Modify: `docs/superpowers/specs/2026-12-09-mapa-contornos.md` (se alguma decisão mudar durante a execução)
- Test: suíte completa

**Interfaces:**
- Consumes: todas as tarefas anteriores.

- [ ] **Step 1: Run the full test suite**

Run: `npx vitest run`
Expected: todos os arquivos e testes verdes (43 anteriores + 13 novos = 56).

- [ ] **Step 2: Run type-check**

Run: `npm run type-check`
Expected: sem erros.

- [ ] **Step 3: Run production build**

Run: `npm run build-only`
Expected: build concluído; verifique que o bundle cresceu aproximadamente 62 KB.

- [ ] **Step 4: Manual browser check**

Com `npm run dev`, confirme:

- tema escuro do app → mapa continua claro, sem "API KEY REQUIRED";
- contornos dos 52 municípios visíveis, com tooltip ao passar o mouse;
- clique em Porto Velho → filtro aplicado e contorno dourado;
- botão "Ajustar" enquadra os municípios com operações;
- operação em distrito (ex.: Izidolândia) → círculo azul visível;
- tela cheia abre, `Esc` fecha e o scroll do app volta ao normal.

- [ ] **Step 5: Commit final (se houver ajustes)**

```bash
git add -A
git commit -m "Valida contornos municipais do mapa"
```
