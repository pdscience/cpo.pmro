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
    expect(pontos[2]!.find("title").text()).toBe("Março: 4");
  });

  it("mostra estado vazio quando todos os meses são zero", () => {
    const wrapper = mount(GraficoLinhaMensal, {
      props: { dados: MESES.map((mes) => ({ mes, total: 0 })) },
    });
    expect(wrapper.text()).toContain("Sem dados");
  });
});
