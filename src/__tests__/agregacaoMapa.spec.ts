import { describe, expect, it } from "vitest";

import type { Operacao } from "@/types";
import { CHAVE_NAO_INFORMADO } from "@/utils/coordenadas";
import { agregarPorMunicipio, calcularIntensidade, calcularRaio, estiloContorno } from "@/utils/mapaOperacoes";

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

  it("agrupa operações sem localização conhecida sob Não informado", () => {
    const dados = agregarPorMunicipio(
      [
        criarOperacao({ id: "vazio", municipio: "" }),
        criarOperacao({ id: "desconhecido", municipio: "Cidade Inexistente" }),
        criarOperacao({ id: "conhecido", municipio: "Porto Velho" }),
      ],
      resolver,
      CHAVE_NAO_INFORMADO,
    );

    expect(dados[CHAVE_NAO_INFORMADO]).toMatchObject({ count: 2, efetivo: 40 });
    expect(dados["Porto Velho"]).toMatchObject({ count: 1, efetivo: 20 });
  });

  it("não usa Não informado quando ao menos um município foi resolvido", () => {
    const dados = agregarPorMunicipio(
      [criarOperacao({ municipio: "Porto Velho, Cidade Inexistente" })],
      resolver,
      CHAVE_NAO_INFORMADO,
    );

    expect(dados["Porto Velho"]).toMatchObject({ count: 1 });
    expect(dados[CHAVE_NAO_INFORMADO]).toBeUndefined();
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
