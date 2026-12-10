import type {
  FiltrosDashboard,
  IndicadoresDashboard,
  ItemRanking,
  Operacao,
} from "@/types";
import {
  CHAVE_NAO_INFORMADO,
  encontrarChaveMunicipio,
} from "@/utils/coordenadas";

export const FILTROS_VAZIOS: FiltrosDashboard = {
  ano: null,
  crp: "",
  municipio: "",
  area: "",
  busca: "",
};

const MESES = [
  "Janeiro",
  "Fevereiro",
  "Março",
  "Abril",
  "Maio",
  "Junho",
  "Julho",
  "Agosto",
  "Setembro",
  "Outubro",
  "Novembro",
  "Dezembro",
];

const ESCAPES_HTML: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

const numeroSeguro = (valor: number | null | undefined): number =>
  Number.isFinite(valor) ? (valor as number) : 0;

export function normalizarTexto(texto: string | null | undefined): string {
  return String(texto ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function escaparHtml(texto: string | null | undefined): string {
  return String(texto ?? "").replace(/[&<>"']/g, (caractere) => ESCAPES_HTML[caractere] ?? caractere);
}

export function municipiosDaOperacao(
  operacao: Pick<Operacao, "municipio">,
): string[] {
  const nomes = (operacao.municipio ?? "")
    .split(/[,/]/)
    .map((nome) => nome.trim())
    .filter(Boolean);
  return [...new Set(nomes)];
}

const ANO_MINIMO = 2025;

export function anosDisponiveis(operacoes: Operacao[]): number[] {
  const anos = new Set<number>();
  for (const operacao of operacoes) {
    const ano = Number((operacao.diaInicio ?? "").slice(0, 4));
    if (Number.isInteger(ano) && ano >= ANO_MINIMO && ano <= 2100) {
      anos.add(ano);
    }
  }
  return [...anos].sort((a, b) => b - a);
}

function unicos(valores: string[]): string[] {
  const vistos = new Set<string>();
  const resultado: string[] = [];
  for (const valor of valores) {
    const limpo = (valor ?? "").trim();
    if (!limpo) continue;
    const chave = normalizarTexto(limpo);
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    resultado.push(limpo);
  }
  return resultado.sort((a, b) => a.localeCompare(b, "pt-BR"));
}

function crpDaOperacao(operacao: Operacao): string {
  return (operacao.comandoRegional || operacao.crp || "").trim();
}

export function crpsDisponiveis(operacoes: Operacao[]): string[] {
  return unicos(operacoes.map(crpDaOperacao));
}

export function municipiosDisponiveis(operacoes: Operacao[]): string[] {
  const nomes = operacoes.flatMap((operacao) => municipiosDaOperacao(operacao));
  const temSemLocalizacao = operacoes.some((operacao) => {
    const municipios = municipiosDaOperacao(operacao);
    return !municipios.some((municipio) =>
      Boolean(encontrarChaveMunicipio(municipio)),
    );
  });

  if (temSemLocalizacao) nomes.push(CHAVE_NAO_INFORMADO);
  return unicos(nomes);
}

export function areasDisponiveis(operacoes: Operacao[]): string[] {
  return unicos(operacoes.map((operacao) => operacao.area ?? ""));
}

export function filtrarOperacoes(
  operacoes: Operacao[],
  filtros: FiltrosDashboard,
): Operacao[] {
  const crpAlvo = normalizarTexto(filtros.crp);
  const municipioAlvo = normalizarTexto(filtros.municipio);
  const chaveMunicipioAlvo = filtros.municipio
    ? encontrarChaveMunicipio(filtros.municipio)
    : undefined;
  const areaAlvo = normalizarTexto(filtros.area);
  const buscaAlvo = normalizarTexto(filtros.busca);

  return operacoes.filter((operacao) => {
    if (
      filtros.ano !== null &&
      !(operacao.diaInicio ?? "").startsWith(String(filtros.ano))
    ) {
      return false;
    }

    if (crpAlvo && normalizarTexto(crpDaOperacao(operacao)) !== crpAlvo) {
      return false;
    }

    if (municipioAlvo) {
      const municipios = municipiosDaOperacao(operacao);

      if (chaveMunicipioAlvo === CHAVE_NAO_INFORMADO) {
        if (municipios.some((municipio) => encontrarChaveMunicipio(municipio))) {
          return false;
        }
      } else if (
        !municipios.some((municipio) => {
          if (normalizarTexto(municipio) === municipioAlvo) return true;
          const chave = encontrarChaveMunicipio(municipio);
          return Boolean(
            chaveMunicipioAlvo && chave && chave === chaveMunicipioAlvo,
          );
        })
      ) {
        return false;
      }
    }

    if (areaAlvo && normalizarTexto(operacao.area) !== areaAlvo) {
      return false;
    }

    if (buscaAlvo) {
      const texto = [
        operacao.nomeOperacaoApoio,
        operacao.municipio,
        operacao.numeroSei,
        operacao.orgaoDemandante,
        operacao.empregoPoliciciamento,
      ]
        .map(normalizarTexto)
        .join(" ");
      if (!texto.includes(buscaAlvo)) return false;
    }

    return true;
  });
}

export function calcularIndicadores(
  operacoes: Operacao[],
): IndicadoresDashboard {
  let recursoEmpregado = 0;
  let valorGasto = 0;
  let efetivo = 0;
  let viaturas = 0;
  let dias = 0;
  let urbana = 0;
  let rural = 0;

  for (const operacao of operacoes) {
    recursoEmpregado += numeroSeguro(operacao.recursoFinanceiroEmpregado);
    valorGasto += numeroSeguro(operacao.valorGasto);
    efetivo += numeroSeguro(operacao.qtdeEfetivo);
    viaturas += numeroSeguro(operacao.qtdeViaturas);
    dias += numeroSeguro(operacao.totalDias);

    const area = normalizarTexto(operacao.area);
    if (area.includes("urbana")) urbana++;
    if (area.includes("rural")) rural++;
  }

  const municipios = new Set(
    operacoes
      .flatMap((operacao) => municipiosDaOperacao(operacao))
      .map(normalizarTexto)
      .filter(Boolean),
  ).size;

  const orgaos = new Set(
    operacoes
      .map((operacao) => normalizarTexto(operacao.orgaoDemandante))
      .filter(Boolean),
  ).size;

  return {
    totalOperacoes: operacoes.length,
    recursoEmpregado,
    valorGasto,
    saldoRestante: recursoEmpregado - valorGasto,
    percentualExecucao:
      recursoEmpregado > 0 ? (valorGasto / recursoEmpregado) * 100 : 0,
    efetivo,
    viaturas,
    dias,
    municipios,
    orgaos,
    urbana,
    rural,
    custoPorEfetivo: efetivo > 0 ? recursoEmpregado / efetivo : 0,
    custoPorDia: dias > 0 ? recursoEmpregado / dias : 0,
  };
}

export function agruparPorMes(
  operacoes: Operacao[],
): { mes: string; total: number }[] {
  const contagem = new Array<number>(12).fill(0);

  for (const operacao of operacoes) {
    const mes = Number((operacao.diaInicio ?? "").split("-")[1]);
    if (Number.isInteger(mes) && mes >= 1 && mes <= 12) {
      contagem[mes - 1] = (contagem[mes - 1] ?? 0) + 1;
    }
  }

  return MESES.map((mes, indice) => ({ mes, total: contagem[indice] ?? 0 }));
}

export function agruparPorChave(
  operacoes: Operacao[],
  seletor: (operacao: Operacao) => string | string[],
  limite?: number,
): ItemRanking[] {
  const mapa = new Map<string, ItemRanking>();

  for (const operacao of operacoes) {
    const bruto = seletor(operacao);
    const lista = (Array.isArray(bruto) ? bruto : [bruto])
      .map((valor) => String(valor ?? "").trim())
      .filter(Boolean);
    const chaves = lista.length
      ? [...new Set(lista)]
      : ["Não informado"];

    for (const chave of chaves) {
      const atual = mapa.get(chave) ?? {
        chave,
        quantidade: 0,
        efetivo: 0,
        recursoEmpregado: 0,
        valorGasto: 0,
      };
      atual.quantidade += 1;
      atual.efetivo += numeroSeguro(operacao.qtdeEfetivo);
      atual.recursoEmpregado += numeroSeguro(operacao.recursoFinanceiroEmpregado);
      atual.valorGasto += numeroSeguro(operacao.valorGasto);
      mapa.set(chave, atual);
    }
  }

  const itens = [...mapa.values()].sort(
    (a, b) =>
      b.quantidade - a.quantidade || a.chave.localeCompare(b.chave, "pt-BR"),
  );

  return typeof limite === "number" ? itens.slice(0, limite) : itens;
}

export function topMunicipios(
  operacoes: Operacao[],
  limite = 5,
): ItemRanking[] {
  return agruparPorChave(
    operacoes,
    (operacao) => municipiosDaOperacao(operacao),
    limite,
  );
}

export function formatarMoeda(valor: number): string {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(numeroSeguro(valor));
}

export function formatarNumero(valor: number, casas = 0): string {
  return new Intl.NumberFormat("pt-BR", {
    maximumFractionDigits: casas,
  }).format(numeroSeguro(valor));
}

export function formatarDataHora(iso: string | null): string {
  if (!iso) return "";
  const data = new Date(iso);
  if (Number.isNaN(data.getTime())) return "";

  const horas = `${String(data.getHours()).padStart(2, "0")}:${String(
    data.getMinutes(),
  ).padStart(2, "0")}`;

  const hoje = new Date();
  const mesmoDia = data.toDateString() === hoje.toDateString();
  if (mesmoDia) return `Atualizado às ${horas}`;

  const dia = String(data.getDate()).padStart(2, "0");
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  return `Atualizado em ${dia}/${mes} às ${horas}`;
}
