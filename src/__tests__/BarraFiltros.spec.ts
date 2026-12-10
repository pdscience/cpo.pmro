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

  it("mantém visível o município filtrado fora da lista de opções", () => {
    const wrapper = montar({
      filtros: { ...base, municipio: "Espigão d'Oeste" },
    });

    const select = wrapper.find('[data-filtro="municipio"]')
      .element as HTMLSelectElement;

    expect(select.value).toBe("Espigão d'Oeste");
  });

  it("mostra a contagem de resultados", () => {
    const wrapper = montar({ totalResultados: 7 });
    expect(wrapper.text()).toContain("7 resultados");
  });
});
