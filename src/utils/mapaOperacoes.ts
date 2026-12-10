import type { Operacao } from "@/types";
import { municipiosDaOperacao } from "@/utils/dashboard";

export interface DadosMunicipioMapa {
  chave: string;
  count: number;
  efetivo: number;
  nomes: string[];
}

export function agregarPorMunicipio(
  operacoes: Operacao[],
  resolverChave: (nome: string) => string | undefined,
  chaveSemLocalizacao?: string,
): Record<string, DadosMunicipioMapa> {
  const porMunicipio: Record<string, DadosMunicipioMapa> = {};

  const registrar = (chave: string, operacao: Operacao) => {
    const atual = porMunicipio[chave] ?? {
      chave,
      count: 0,
      efetivo: 0,
      nomes: [],
    };

    atual.count++;
    atual.efetivo += operacao.qtdeEfetivo ?? 0;
    if (
      operacao.nomeOperacaoApoio &&
      !atual.nomes.includes(operacao.nomeOperacaoApoio)
    ) {
      atual.nomes.push(operacao.nomeOperacaoApoio);
    }

    porMunicipio[chave] = atual;
  };

  for (const operacao of operacoes) {
    let localizada = false;

    for (const nome of municipiosDaOperacao(operacao)) {
      const chave = resolverChave(nome);
      if (!chave) continue;
      localizada = true;
      registrar(chave, operacao);
    }

    if (!localizada && chaveSemLocalizacao) {
      registrar(chaveSemLocalizacao, operacao);
    }
  }

  return porMunicipio;
}

export function calcularRaio(count: number): number {
  return count > 0 ? Math.min(6 + count * 2, 20) : 5;
}

export interface EstiloContorno {
  fillColor: string;
  fillOpacity: number;
  color: string;
  weight: number;
}

export function calcularIntensidade(count: number, maxCount: number): number {
  const valor = Number.isFinite(count) && count > 0 ? count : 0;
  const maximo = Number.isFinite(maxCount) && maxCount > 0 ? maxCount : valor;
  if (valor === 0 || maximo === 0) return 0;

  return Math.round((0.1 + Math.min(valor / maximo, 1) * 0.25) * 100) / 100;
}

export function estiloContorno(
  count: number,
  maxCount: number,
  destaque: boolean,
): EstiloContorno {
  if (destaque) {
    return {
      fillColor: "#d4a017",
      fillOpacity:
        count > 0 ? Math.max(calcularIntensidade(count, maxCount), 0.28) : 0.22,
      color: "#d4a017",
      weight: 3,
    };
  }

  if (!Number.isFinite(count) || count <= 0) {
    return {
      fillColor: "#cbd5e1",
      fillOpacity: 0.35,
      color: "#ffffff",
      weight: 1,
    };
  }

  return {
    fillColor: "#1e3a5f",
    fillOpacity: calcularIntensidade(count, maxCount),
    color: "#ffffff",
    weight: 1,
  };
}
