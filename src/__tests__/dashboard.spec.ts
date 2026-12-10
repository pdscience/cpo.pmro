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
  municipiosDisponiveis,
} from "@/utils/dashboard";
import { CHAVE_NAO_INFORMADO } from "@/utils/coordenadas";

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

  it("filtra por município usando a chave canônica do mapa", () => {
    const comAlias = [criarOperacao({ municipio: "Alvorada do Oeste" })];
    expect(
      filtrarOperacoes(comAlias, filtros({ municipio: "Alvorada d'Oeste" })),
    ).toHaveLength(1);

    const espigao = [criarOperacao({ municipio: "Espigão do Oeste" })];
    expect(
      filtrarOperacoes(espigao, filtros({ municipio: "Espigão d'Oeste" })),
    ).toHaveLength(1);
  });

  it("separa municípios compostos por barra", () => {
    expect(
      municipiosDaOperacao({
        municipio: "CABIXI / MACHADINHO D'OESTE / NOVA MAMORÉ",
      }),
    ).toEqual(["CABIXI", "MACHADINHO D'OESTE", "NOVA MAMORÉ"]);
  });

  it("filtra localidades especiais em municípios compostos por barra", () => {
    const compostas = [
      criarOperacao({ id: "it", municipio: "ITINERANTE / MACHADINHO D'OESTE" }),
    ];

    expect(
      filtrarOperacoes(compostas, filtros({ municipio: "Itinerante" })).map(
        (operacao) => operacao.id,
      ),
    ).toEqual(["it"]);
    expect(
      filtrarOperacoes(compostas, filtros({ municipio: "Machadinho d'Oeste" })).map(
        (operacao) => operacao.id,
      ),
    ).toEqual(["it"]);
  });

  it("inclui Não informado na lista quando a planilha não informa o município", () => {
    const lista = municipiosDisponiveis([
      criarOperacao({ municipio: "" }),
      criarOperacao({ id: "op-2", municipio: "Porto Velho" }),
    ]);

    expect(lista).toContain(CHAVE_NAO_INFORMADO);
    expect(lista).toContain("Porto Velho");
  });

  it("filtra as operações sem município ao selecionar Não informado", () => {
    const semMunicipio = [
      criarOperacao({ id: "sem", municipio: "" }),
      criarOperacao({ id: "com", municipio: "Porto Velho" }),
    ];

    const resultado = filtrarOperacoes(
      semMunicipio,
      filtros({ municipio: CHAVE_NAO_INFORMADO }),
    );

    expect(resultado.map((operacao) => operacao.id)).toEqual(["sem"]);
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
