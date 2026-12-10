import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { flushPromises, mount } from "@vue/test-utils";
import { nextTick } from "vue";
import type { Operacao } from "@/types";
import {
  CHAVE_NAO_INFORMADO,
  coordenadasMunicipiosRO,
  localidadesEspeciaisRO,
} from "@/utils/coordenadas";
import MapaOperacoes from "@/components/dashboard/MapaOperacoes.vue";

const leaflet = vi.hoisted(() => ({
  invalidar: vi.fn(),
  setUrl: vi.fn(),
  tileUrls: [] as string[],
  popups: [] as string[],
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
}));

vi.mock("leaflet", () => {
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
    createPane: () => ({ style: {} }),
    fitBounds: (...args: unknown[]) => {
      leaflet.fitBounds(...args);
      return mapa;
    },
    closePopup: vi.fn(),
    getZoom: () => 7,
  };
  const L = {
    map: () => mapa,
    tileLayer: (url: string) => {
      leaflet.tileUrls.push(url);
      return camada();
    },
    circleMarker: (...args: unknown[]) => {
      leaflet.circleArgs.push(args);
      return camada();
    },
    geoJSON: (
      dados: typeof leaflet.geoJsonDados,
      opcoes: typeof leaflet.geoJsonOpcoes,
    ) => {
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
    control: { scale: () => ({ addTo: () => {} }) },
    latLngBounds: () => {
      const limites = { extend: () => limites, isValid: () => true };
      return limites;
    },
    Icon: { Default: class { static mergeOptions() {} } },
  };
  return { default: L, ...L };
});

const nomeDaCoordenada = (coordenada: unknown) => {
  if (!Array.isArray(coordenada)) return undefined;
  const entradas: Array<[string, [number, number]]> = [
    ...Object.entries(coordenadasMunicipiosRO),
    ...Object.entries(localidadesEspeciaisRO).map(
      ([nome, localidade]) => [nome, localidade.coords] as [string, [number, number]],
    ),
  ];
  return entradas.find(
    ([, valor]) =>
      valor[0] === coordenada[0] && valor[1] === coordenada[1],
  )?.[0];
};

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
  leaflet.tooltips.length = 0;
  leaflet.circleArgs.length = 0;
  leaflet.geoJsonDados = null;
  leaflet.geoJsonOpcoes = null;
  leaflet.tileUrls.length = 0;
  leaflet.invalidar.mockClear();
  leaflet.fitBounds.mockClear();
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

  it("preserva as classes que o Leaflet adiciona ao contêiner na tela cheia", async () => {
    const wrapper = mount(MapaOperacoes, { props: { operacoes: [] } });
    await flushPromises();

    const container = wrapper.find('[data-mapa]');
    container.element.classList.add("leaflet-container");

    await wrapper.find('[data-acao="expandir"]').trigger("click");
    await flushPromises();

    expect(container.element.classList.contains("leaflet-container")).toBe(true);
    wrapper.unmount();
  });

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

  it("mostra bolhas para sedes municipais e distritos com operações", async () => {
    const wrapper = mount(MapaOperacoes, {
      props: {
        operacoes: [
          criarOperacao({ id: "a", municipio: "Izidolândia" }),
          criarOperacao({ id: "b", municipio: "Porto Velho" }),
          criarOperacao({ id: "c", municipio: "Vilhena" }),
        ],
      },
    });
    await flushPromises();

    const nomes = leaflet.circleArgs
      .map(([coordenada]) => nomeDaCoordenada(coordenada))
      .filter(Boolean);

    expect(nomes).toContain("Izidolândia");
    expect(nomes).toContain("Porto Velho");
    expect(nomes).toContain("Vilhena");
    wrapper.unmount();
  });

  it("não desenha círculos quando não há operações", async () => {
    const wrapper = mount(MapaOperacoes, { props: { operacoes: [] } });
    await flushPromises();

    expect(leaflet.circleArgs).toHaveLength(0);
    wrapper.unmount();
  });

  it("mostra localidades especiais com marcador próprio", async () => {
    const wrapper = mount(MapaOperacoes, {
      props: {
        operacoes: [criarOperacao({ municipio: "ITINERANTE" })],
      },
    });
    await flushPromises();

    const nomes = leaflet.circleArgs
      .map(([coordenada]) => nomeDaCoordenada(coordenada))
      .filter(Boolean);

    expect(nomes).toContain("Itinerante");
    expect(leaflet.popups.join("")).toContain("Localidade especial");
    wrapper.unmount();
  });

  it("mostra operações sem município com o marcador Não informado", async () => {
    const wrapper = mount(MapaOperacoes, {
      props: { operacoes: [criarOperacao({ municipio: "" })] },
    });
    await flushPromises();

    const nomes = leaflet.circleArgs
      .map(([coordenada]) => nomeDaCoordenada(coordenada))
      .filter(Boolean);

    expect(nomes).toContain(CHAVE_NAO_INFORMADO);
    expect(leaflet.popups.join("")).toContain("sem município informado");
    wrapper.unmount();
  });

  it("emite o município ao clicar no botão do popup", async () => {
    const wrapper = mount(MapaOperacoes, {
      props: { operacoes: [criarOperacao()] },
    });
    await flushPromises();

    const container = wrapper.find('[data-mapa]');
    const botao = document.createElement("button");
    botao.setAttribute("data-filtrar-municipio", "Porto Velho");
    container.element.appendChild(botao);
    botao.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    await nextTick();

    expect(wrapper.emitted("filtrar-municipio")?.[0]).toEqual(["Porto Velho"]);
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

  it("escapa nomes da planilha nos popups", async () => {
    const wrapper = mount(MapaOperacoes, {
      props: {
        operacoes: [criarOperacao({ nomeOperacaoApoio: "<img src=x onerror=alert(1)>" })],
      },
    });
    await flushPromises();
    const html = leaflet.popups.join("");
    expect(html).toContain("&lt;img");
    expect(html).not.toContain("<img");
    wrapper.unmount();
  });
});
