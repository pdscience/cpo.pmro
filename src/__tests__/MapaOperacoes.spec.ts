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
