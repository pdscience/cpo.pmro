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
    expect(dados["Porto Velho"]!.nomes).toEqual(["Operação Centro"]);
  });

  it("calcula o raio com padrão e limite", () => {
    expect(calcularRaio(0)).toBe(5);
    expect(calcularRaio(3)).toBe(12);
    expect(calcularRaio(50)).toBe(20);
  });
});
