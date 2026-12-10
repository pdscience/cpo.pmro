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
    expect(wrapper.get('[data-progresso]').attributes("style")).toContain("66.67%");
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
    await linhas[0]!.trigger("click");
    expect(wrapper.emitted("selecionar")?.[0]).toEqual(["A"]);
  });

  it("mostra estado vazio", () => {
    const wrapper = mount(ListaRanking, { props: { titulo: "Por tipo", itens: [] } });
    expect(wrapper.text()).toContain("Sem dados");
  });
});
