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
  it("mostra KPIs de todos os anos por padrão e passa o recorte para o mapa", () => {
    const pinia = createPinia();
    const store = useOperacaoStore(pinia);
    store.operacoes = [
      criarOperacao(),
      criarOperacao({ id: "op-2", diaInicio: `${ANO - 1}-05-20`, valorGasto: 5000 }),
    ];

    const wrapper = mount(DashboardView, { global: { plugins: [pinia] } });

    expect(wrapper.text()).toContain(`Dashboard Estratégico`);
    expect(wrapper.text()).toContain("Todos os anos");
    expect(wrapper.text()).toContain("65%");
    expect(wrapper.find('[data-test="mapa"]').text()).toBe("2");
  });

  it("não transforma o município ausente em filtro clicável", () => {
    const pinia = createPinia();
    const store = useOperacaoStore(pinia);
    store.operacoes = [criarOperacao({ municipio: "" })];

    const wrapper = mount(DashboardView, { global: { plugins: [pinia] } });

    const linhas = wrapper.findAll("[data-item-ranking]");
    expect(linhas.some((linha) => linha.text().includes("Não informado"))).toBe(false);
    expect(wrapper.text()).toContain("Dashboard Estratégico");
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
