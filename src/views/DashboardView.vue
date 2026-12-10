<script setup lang="ts">
import { computed, ref } from "vue";

import ThemeToggle from "@/components/ThemeToggle.vue";
import BarraFiltros from "@/components/dashboard/BarraFiltros.vue";
import CartaoKpi from "@/components/dashboard/CartaoKpi.vue";
import GraficoLinhaMensal from "@/components/dashboard/GraficoLinhaMensal.vue";
import GraficoRosca from "@/components/dashboard/GraficoRosca.vue";
import ListaRanking from "@/components/dashboard/ListaRanking.vue";
import MapaOperacoes from "@/components/dashboard/MapaOperacoes.vue";
import { useOperacaoStore } from "@/stores/operacao";
import type { FiltrosDashboard } from "@/types";
import {
  FILTROS_VAZIOS,
  agruparPorChave,
  agruparPorMes,
  anosDisponiveis,
  areasDisponiveis,
  calcularIndicadores,
  crpsDisponiveis,
  filtrarOperacoes,
  formatarDataHora,
  municipiosDisponiveis,
  topMunicipios,
} from "@/utils/dashboard";

const store = useOperacaoStore();

const filtros = ref<FiltrosDashboard>({
  ...FILTROS_VAZIOS,
  ano: new Date().getFullYear(),
});

const anos = computed(() => {
  const lista = anosDisponiveis(store.operacoesReais);
  const selecionado = filtros.value.ano;
  if (selecionado !== null && !lista.includes(selecionado)) {
    return [...lista, selecionado].sort((a, b) => b - a);
  }
  return lista;
});

const crps = computed(() => crpsDisponiveis(store.operacoesReais));
const municipios = computed(() => municipiosDisponiveis(store.operacoesReais));
const areas = computed(() => areasDisponiveis(store.operacoesReais));

const dadosFiltrados = computed(() =>
  filtrarOperacoes(store.operacoesReais, filtros.value),
);

const indicadores = computed(() => calcularIndicadores(dadosFiltrados.value));

const porMes = computed(() => agruparPorMes(dadosFiltrados.value));

const porTipo = computed(() =>
  agruparPorChave(
    dadosFiltrados.value,
    (op) => op.empregoPoliciciamento || "Não informado",
    10,
  ),
);

const porCrp = computed(() =>
  agruparPorChave(
    dadosFiltrados.value,
    (op) => op.comandoRegional || op.crp || "Não informado",
    10,
  ),
);

const porOrgao = computed(() =>
  agruparPorChave(
    dadosFiltrados.value,
    (op) => op.orgaoDemandante || "Não informado",
    10,
  ),
);

const municipiosTop = computed(() =>
  topMunicipios(dadosFiltrados.value, 5).filter(
    (item) => item.chave !== "Não informado",
  ),
);

const segmentosArea = computed(() => [
  {
    rotulo: "Urbana",
    valor: indicadores.value.urbana,
    cor: "var(--color-pmro-blue)",
  },
  {
    rotulo: "Rural",
    valor: indicadores.value.rural,
    cor: "var(--color-success)",
  },
]);

const anoRotulo = computed(() =>
  filtros.value.ano === null ? "Todos os anos" : String(filtros.value.ano),
);

const atualizadoEm = computed(() => formatarDataHora(store.ultimaAtualizacao));

const carregandoInicial = computed(
  () => store.loading && store.operacoesReais.length === 0,
);

const semResultados = computed(
  () => !store.loading && dadosFiltrados.value.length === 0,
);

const atualizarFiltros = (novos: FiltrosDashboard) => {
  filtros.value = novos;
};

const aplicarMunicipio = (municipio: string) => {
  filtros.value = { ...filtros.value, municipio };
};

const limparFiltros = () => {
  filtros.value = { ...FILTROS_VAZIOS, ano: filtros.value.ano };
};
</script>

<template>
  <div class="space-y-6">
    <header class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-(--color-text-primary)">
          Dashboard Estratégico - {{ anoRotulo }}
        </h1>
        <p class="text-(--color-text-muted)">
          {{ indicadores.totalOperacoes }}
          {{ indicadores.totalOperacoes === 1 ? "operação no recorte" : "operações no recorte" }}
          <span v-if="atualizadoEm" class="text-(--color-text-muted)">
            · {{ atualizadoEm }}
          </span>
        </p>
      </div>

      <div class="flex items-center gap-4">
        <ThemeToggle />
        <div class="flex items-center gap-3">
          <span class="text-sm text-(--color-text-muted)">Usuário:</span>
          <span class="font-medium text-(--color-pmro)">
            {{ store.usuarioAtual?.nome }}
          </span>
          <span
            v-if="store.usuarioAtual"
            class="rounded-full bg-(--color-pmro)/10 px-2 py-1 text-xs text-(--color-pmro)"
          >
            {{ store.usuarioAtual.perfil.replace("_", " ") }}
          </span>
        </div>
      </div>
    </header>

    <BarraFiltros
      :filtros="filtros"
      :anos="anos"
      :crps="crps"
      :municipios="municipios"
      :areas="areas"
      :total-resultados="dadosFiltrados.length"
      :carregando="store.loading"
      @update:filtros="atualizarFiltros"
    />

    <div v-if="carregandoInicial" class="space-y-4" aria-busy="true">
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div v-for="n in 4" :key="n" class="skeleton h-28"></div>
      </div>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-6">
        <div v-for="n in 6" :key="n" class="skeleton h-24"></div>
      </div>
      <div class="skeleton h-[540px]"></div>
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div class="skeleton h-64"></div>
        <div class="skeleton h-64"></div>
      </div>
    </div>

    <div
      v-else-if="semResultados"
      class="card flex flex-col items-center justify-center gap-3 px-6 py-16 text-center"
    >
      <div
        class="flex h-12 w-12 items-center justify-center rounded-full bg-(--color-surface-elevated) text-(--color-text-muted)"
      >
        <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
          />
        </svg>
      </div>
      <p class="text-lg font-semibold text-(--color-text-primary)">
        Nenhuma operação encontrada
      </p>
      <p class="max-w-md text-sm text-(--color-text-muted)">
        Não há operações para os filtros selecionados. Ajuste o recorte ou limpe os
        filtros para ver todos os registros disponíveis.
      </p>
      <button
        type="button"
        class="mt-2 rounded-lg bg-(--color-pmro-blue) px-4 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-90"
        @click="limparFiltros"
      >
        Limpar filtros
      </button>
    </div>

    <template v-else>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <CartaoKpi
          rotulo="Recurso Empregado"
          :valor="indicadores.recursoEmpregado"
          formato="moeda"
          cor="azul"
        >
          <template #icone>
            <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </template>
        </CartaoKpi>

        <CartaoKpi
          rotulo="Valor Gasto"
          :valor="indicadores.valorGasto"
          formato="moeda"
          cor="verde"
        >
          <template #icone>
            <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </template>
        </CartaoKpi>

        <CartaoKpi
          rotulo="Execução Orçamentária"
          :valor="indicadores.percentualExecucao"
          formato="percentual"
          cor="ouro"
          :progresso="indicadores.percentualExecucao"
        >
          <template #icone>
            <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
          </template>
        </CartaoKpi>

        <CartaoKpi
          rotulo="Efetivo Empregado"
          :valor="indicadores.efetivo"
          formato="numero"
          cor="roxo"
        >
          <template #icone>
            <svg class="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          </template>
        </CartaoKpi>
      </div>

      <div class="grid grid-cols-2 gap-4 lg:grid-cols-3 xl:grid-cols-6">
        <CartaoKpi
          rotulo="Operações"
          :valor="indicadores.totalOperacoes"
          cor="ciano"
          compacto
        >
          <template #icone>
            <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
              />
            </svg>
          </template>
        </CartaoKpi>

        <CartaoKpi rotulo="Viaturas" :valor="indicadores.viaturas" cor="rosa" compacto>
          <template #icone>
            <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M3 13l1.5-4.5A2 2 0 016.4 7h11.2a2 2 0 011.9 1.5L21 13m-18 0h18m-18 0v5h3m15-5v5h-3m-12 0a2 2 0 104 0m8 0a2 2 0 104 0"
              />
            </svg>
          </template>
        </CartaoKpi>

        <CartaoKpi
          rotulo="Municípios"
          :valor="indicadores.municipios"
          cor="azul"
          compacto
        >
          <template #icone>
            <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
              />
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          </template>
        </CartaoKpi>

        <CartaoKpi rotulo="Órgãos" :valor="indicadores.orgaos" cor="ouro" compacto>
          <template #icone>
            <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
              />
            </svg>
          </template>
        </CartaoKpi>

        <CartaoKpi
          rotulo="Custo / Efetivo"
          :valor="indicadores.custoPorEfetivo"
          formato="moeda"
          cor="verde"
          compacto
        >
          <template #icone>
            <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
          </template>
        </CartaoKpi>

        <CartaoKpi
          rotulo="Custo / Dia"
          :valor="indicadores.custoPorDia"
          formato="moeda"
          cor="roxo"
          compacto
        >
          <template #icone>
            <svg class="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
              />
            </svg>
          </template>
        </CartaoKpi>
      </div>

      <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div class="lg:col-span-8">
          <MapaOperacoes
            :operacoes="dadosFiltrados"
            :municipio-filtrado="filtros.municipio"
            @filtrar-municipio="aplicarMunicipio"
          />
        </div>

        <div class="card p-6 lg:col-span-4">
          <ListaRanking
            titulo="Top 5 municípios"
            :itens="municipiosTop"
            mostrar-efetivo
            clicavel
            vazio="Sem municípios no recorte"
            @selecionar="aplicarMunicipio"
          />
        </div>

        <div class="lg:col-span-4">
          <GraficoRosca :segmentos="segmentosArea" titulo="Operações por área" />
        </div>

        <div class="lg:col-span-8">
          <GraficoLinhaMensal :dados="porMes" titulo="Evolução mensal" />
        </div>

        <div class="card p-6 lg:col-span-4">
          <ListaRanking
            titulo="Por tipo de policiamento"
            :itens="porTipo"
            vazio="Sem dados de policiamento"
          />
        </div>

        <div class="card p-6 lg:col-span-4">
          <ListaRanking
            titulo="Por comando regional"
            :itens="porCrp"
            vazio="Sem dados de CRP"
          />
        </div>

        <div class="card p-6 lg:col-span-4">
          <ListaRanking
            titulo="Por órgão demandante"
            :itens="porOrgao"
            vazio="Sem dados de órgão"
          />
        </div>
      </div>
    </template>
  </div>
</template>
