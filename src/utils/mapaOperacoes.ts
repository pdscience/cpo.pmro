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
): Record<string, DadosMunicipioMapa> {
  const porMunicipio: Record<string, DadosMunicipioMapa> = {};

  for (const operacao of operacoes) {
    for (const nome of municipiosDaOperacao(operacao)) {
      const chave = resolverChave(nome);
      if (!chave) continue;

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
    }
  }

  return porMunicipio;
}

export function calcularRaio(count: number): number {
  return count > 0 ? Math.min(6 + count * 2, 20) : 5;
}
