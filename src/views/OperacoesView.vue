<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useRouter } from "vue-router";
import { useOperacaoStore } from "@/stores/operacao";

import { encontrarChaveMunicipio } from "@/utils/coordenadas";
import { normalizarTexto } from "@/utils/dashboard";

import MapaOperacoes from "@/components/dashboard/MapaOperacoes.vue";

const router = useRouter();
const store = useOperacaoStore();

const busca = ref("");
const filtroStatus = ref("");
const filtroMunicipio = ref("");
const filtroOrganizacao = ref("");
const filtroOrgao = ref("");
const filtroCRP = ref("");
const filtroArea = ref("");
const filtroPoliciamento = ref("");
const filtroTipoRecurso = ref("");
const paginaAtual = ref(1);
const itensPorPagina = 20;

watch(
  [
    busca,
    filtroStatus,
    filtroMunicipio,
    filtroOrganizacao,
    filtroOrgao,
    filtroCRP,
    filtroArea,
    filtroPoliciamento,
    filtroTipoRecurso,
  ],
  () => {
    paginaAtual.value = 1;
  },
);

const operacoesFiltradas = computed(() => {
  return store.operacoesReais.filter((op) => {
    const buscaLower = busca.value.toLowerCase();
    const matchesBusca =
      !busca.value ||
      op.nomeOperacaoApoio?.toLowerCase().includes(buscaLower) ||
      op.numeroSei?.toLowerCase().includes(buscaLower) ||
      op.codOperacaoSiseg?.toLowerCase().includes(buscaLower);

    const matchesStatus = !filtroStatus.value || op.status === filtroStatus.value;
    const matchesMunicipio =
      !filtroMunicipio.value ||
      (op.municipio &&
        (normalizarTexto(op.municipio) === normalizarTexto(filtroMunicipio.value) ||
          encontrarChaveMunicipio(op.municipio) ===
            encontrarChaveMunicipio(filtroMunicipio.value)));
    const matchesOrganizacao =
      !filtroOrganizacao.value ||
      (op.organizacaoPolicialMilitar &&
        op.organizacaoPolicialMilitar
          .toLowerCase()
          .includes(filtroOrganizacao.value.toLowerCase()));
    const matchesOrgao =
      !filtroOrgao.value ||
      (op.orgaoDemandante &&
        op.orgaoDemandante.toLowerCase().includes(filtroOrgao.value.toLowerCase()));
    const matchesCRP =
      !filtroCRP.value ||
      (op.comandoRegional &&
        op.comandoRegional.toLowerCase().trim() === filtroCRP.value.toLowerCase().trim()) ||
      (op.crp && op.crp.toLowerCase().trim() === filtroCRP.value.toLowerCase().trim());
    const matchesArea =
      !filtroArea.value ||
      (op.area && op.area.toLowerCase().includes(filtroArea.value.toLowerCase()));
    const matchesPoliciamento =
      !filtroPoliciamento.value ||
      (op.empregoPoliciciamento &&
        op.empregoPoliciciamento.toLowerCase().includes(filtroPoliciamento.value.toLowerCase()));
    const matchesTipoRecurso =
      !filtroTipoRecurso.value ||
      (op.tipoRecurso &&
        op.tipoRecurso.toLowerCase().includes(filtroTipoRecurso.value.toLowerCase()));

    return (
      matchesBusca &&
      matchesStatus &&
      matchesMunicipio &&
      matchesOrganizacao &&
      matchesOrgao &&
      matchesCRP &&
      matchesArea &&
      matchesPoliciamento &&
      matchesTipoRecurso
    );
  });
});

const municipiosUnicos = computed(() => {
  const vistos = new Set<string>();
  const resultado: string[] = [];
  for (const op of store.operacoesReais) {
    const mun = op.municipio;
    if (!mun) continue;
    const chave = normalizarTexto(mun);
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    resultado.push(mun);
  }
  return resultado.sort((a, b) => a.localeCompare(b, "pt-BR"));
});

const orgaosUnicos = computed(() => {
  return [...new Set(store.operacoesReais.map((op) => op.orgaoDemandante).filter((o) => o))];
});

const organizacoesUnicas = computed(() => {
  return [
    ...new Set(store.operacoesReais.map((op) => op.organizacaoPolicialMilitar).filter((o) => o)),
  ];
});

const crpsUnicos = computed(() => {
  return [
    ...new Set(
      store.operacoesReais.map((op) => (op.comandoRegional || op.crp)?.trim()).filter((c) => c),
    ),
  ];
});

const areasUnicas = computed(() => {
  return [...new Set(store.operacoesReais.map((op) => op.area).filter((a) => a))];
});

const tiposRecursoUnicos = computed(() => {
  return [...new Set(store.operacoesReais.map((op) => op.empregoPoliciciamento).filter((t) => t))];
});

const recursosUnicos = computed(() => {
  return [...new Set(store.operacoesReais.map((op) => op.tipoRecurso).filter((r) => r))];
});

const totalPaginas = computed(() => Math.ceil(operacoesFiltradas.value.length / itensPorPagina));

const operacoesPaginadas = computed(() => {
  const inicio = (paginaAtual.value - 1) * itensPorPagina;
  const fim = inicio + itensPorPagina;
  return operacoesFiltradas.value.slice(inicio, fim);
});

const irParaPagina = (pagina: number) => {
  if (pagina >= 1 && pagina <= totalPaginas.value) {
    paginaAtual.value = pagina;
  }
};

const formatCurrency = (value: number) => {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);
};

const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString("pt-BR");
};

const getStatusColor = (status: string) => {
  const colors: Record<string, string> = {
    rascunho: "bg-(--color-surface-elevated) text-(--color-text-secondary)",
    pendente: "bg-(--color-warning)/10 text-(--color-warning)",
    aprovado: "bg-(--color-success)/10 text-(--color-success)",
    rejeitado: "bg-(--color-pmro-danger)/10 text-(--color-pmro-danger)",
  };
  return colors[status] || "bg-(--color-surface-elevated) text-(--color-text-secondary)";
};

const getStatusLabel = (status: string) => {
  const labels: Record<string, string> = {
    rascunho: "Rascunho",
    pendente: "Pendente",
    aprovado: "Aprovado",
    rejeitado: "Rejeitado",
  };
  return labels[status] || status;
};

const limparFiltros = () => {
  busca.value = "";
  filtroStatus.value = "";
  filtroMunicipio.value = "";
  filtroOrganizacao.value = "";
  filtroOrgao.value = "";
  filtroCRP.value = "";
  filtroArea.value = "";
  filtroPoliciamento.value = "";
  filtroTipoRecurso.value = "";
};

const totalOperacoesFiltradas = computed(() => operacoesFiltradas.value.length);

const totalEfetivoFiltrado = computed(
  () =>
    operacoesFiltradas.value.reduce((soma, op) => soma + (op.qtdeEfetivo || 0), 0),
);

const totalViaturasFiltradas = computed(
  () =>
    operacoesFiltradas.value.reduce((soma, op) => soma + (op.qtdeViaturas || 0), 0),
);

const totalRecursoFiltrado = computed(
  () =>
    operacoesFiltradas.value.reduce(
      (soma, op) => soma + (op.recursoFinanceiroEmpregado || 0),
      0,
    ),
);

const temFiltroAtivo = computed(
  () =>
    !!busca.value ||
    !!filtroStatus.value ||
    !!filtroMunicipio.value ||
    !!filtroOrganizacao.value ||
    !!filtroOrgao.value ||
    !!filtroCRP.value ||
    !!filtroArea.value ||
    !!filtroPoliciamento.value ||
    !!filtroTipoRecurso.value,
);

const chipsFiltrosAtivos = computed(() => {
  const chips: Array<[string, string]> = [];
  if (busca.value) chips.push(["busca", busca.value]);
  if (filtroStatus.value) chips.push(["status", filtroStatus.value]);
  if (filtroMunicipio.value) chips.push(["municipio", filtroMunicipio.value]);
  if (filtroOrganizacao.value)
    chips.push(["organizacao", filtroOrganizacao.value]);
  if (filtroOrgao.value) chips.push(["orgao", filtroOrgao.value]);
  if (filtroCRP.value) chips.push(["crp", filtroCRP.value]);
  if (filtroArea.value) chips.push(["area", filtroArea.value]);
  if (filtroPoliciamento.value)
    chips.push(["policiamento", filtroPoliciamento.value]);
  if (filtroTipoRecurso.value)
    chips.push(["tipoRecurso", filtroTipoRecurso.value]);
  return chips;
});

const removerChipFiltro = (campo: string) => {
  switch (campo) {
    case "busca":
      busca.value = "";
      break;
    case "status":
      filtroStatus.value = "";
      break;
    case "municipio":
      filtroMunicipio.value = "";
      break;
    case "organizacao":
      filtroOrganizacao.value = "";
      break;
    case "orgao":
      filtroOrgao.value = "";
      break;
    case "crp":
      filtroCRP.value = "";
      break;
    case "area":
      filtroArea.value = "";
      break;
    case "policiamento":
      filtroPoliciamento.value = "";
      break;
    case "tipoRecurso":
      filtroTipoRecurso.value = "";
      break;
  }
};

const calcularIndicadores = (op: (typeof store.operacoes)[0]) => {
  const dias = op.totalDias > 0 ? op.totalDias : 1;
  const efetivo = op.qtdeEfetivo > 0 ? op.qtdeEfetivo : 1;

  return {
    valorPorDia: op.recursoFinanceiroEmpregado / dias,
    efetivoPorDia: op.qtdeEfetivo / dias,
    valorPorPessoa: op.recursoFinanceiroEmpregado / efetivo,
    valorPorPessoaPorDia: op.recursoFinanceiroEmpregado / (efetivo * dias),
  };
};
</script>

<template>
  <div class="space-y-6">
    <!-- Header -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
      <div>
        <h1 class="text-2xl font-bold text-(--color-text-primary) tracking-tight">
          Operações
        </h1>
        <p class="text-(--color-text-muted)">
          {{ totalOperacoesFiltradas }} operação{{ totalOperacoesFiltradas !== 1 ? 's' : '' }} cadastrada{{ totalOperacoesFiltradas !== 1 ? 's' : '' }}
        </p>
      </div>
      <div class="flex items-center gap-2">
        <button
          @click="limparFiltros"
          :disabled="!temFiltroAtivo"
          class="px-3 py-2 rounded-lg border border-(--color-border) text-xs font-medium text-(--color-text-muted) hover:bg-(--color-surface-elevated) disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Limpar filtros
        </button>
      </div>
    </div>

    <!-- KPIs -->
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <div
        class="card p-5 rounded-xl border border-(--color-border-subtle) bg-(--color-surface)"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium text-(--color-text-muted) uppercase tracking-wider">
              Total de Operações
            </p>
            <p class="text-2xl font-bold text-(--color-text-primary) mt-1">
              {{ totalOperacoesFiltradas }}
            </p>
          </div>
          <div class="w-10 h-10 rounded-lg bg-(--color-pmro)/10 flex items-center justify-center text-(--color-pmro)">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 012 2h2a2 2 0 012-2M9 5a2 2 0 012-2h2a2 2 0 012-2"
              />
            </svg>
          </div>
        </div>
      </div>

      <div
        class="card p-5 rounded-xl border border-(--color-border-subtle) bg-(--color-surface)"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium text-(--color-text-muted) uppercase tracking-wider">
              Efetivo Empregado
            </p>
            <p class="text-2xl font-bold text-(--color-text-primary) mt-1">
              {{ totalEfetivoFiltrado }}
            </p>
          </div>
          <div class="w-10 h-10 rounded-lg bg-(--color-pmro-blue)/10 flex items-center justify-center text-(--color-pmro-blue)">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          </div>
        </div>
      </div>

      <div
        class="card p-5 rounded-xl border border-(--color-border-subtle) bg-(--color-surface)"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium text-(--color-text-muted) uppercase tracking-wider">
              Viaturas
            </p>
            <p class="text-2xl font-bold text-(--color-text-primary) mt-1">
              {{ totalViaturasFiltradas }}
            </p>
          </div>
          <div class="w-10 h-10 rounded-lg bg-(--color-pmro-accent)/10 flex items-center justify-center text-(--color-pmro-accent)">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M3 13l1.5-4.5A2 2 0 016.4 7h11.2a2 2 0 011.9 1.5L21 13m-18 0h18m-18 0v5h3m15-5v5h-3m-12 0a2 2 0 104 0m8 0a2 2 0 104 0"
              />
            </svg>
          </div>
        </div>
      </div>

      <div
        class="card p-5 rounded-xl border border-(--color-border-subtle) bg-(--color-surface)"
      >
        <div class="flex items-center justify-between">
          <div>
            <p class="text-xs font-medium text-(--color-text-muted) uppercase tracking-wider">
              Recurso Empregado
            </p>
            <p class="text-2xl font-bold text-(--color-text-primary) mt-1">
              {{ formatCurrency(totalRecursoFiltrado) }}
            </p>
          </div>
          <div class="w-10 h-10 rounded-lg bg-(--color-pmro-gold)/10 flex items-center justify-center text-(--color-pmro-gold)">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2 1.343 2 3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
        </div>
      </div>
    </div>

    <div class="card p-5 rounded-xl border border-(--color-border-subtle) bg-(--color-surface)">
      <div class="flex items-center justify-between mb-4">
        <div class="flex items-center gap-2">
          <svg class="w-4 h-4 text-(--color-text-muted)" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <h3 class="text-sm font-semibold text-(--color-text-primary)">Filtros</h3>
        </div>
        <button
          @click="limparFiltros"
          :disabled="!temFiltroAtivo"
          class="text-xs font-medium text-(--color-pmro) hover:text-(--color-pmro) hover:underline disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Limpar tudo
        </button>
      </div>

      <div v-if="temFiltroAtivo" class="flex flex-wrap gap-2 mb-4">
        <span
          v-for="[campo, valor] in chipsFiltrosAtivos"
          :key="campo"
          class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-(--color-pmro)/10 text-(--color-pmro) text-xs font-medium border border-(--color-pmro)/20"
        >
          <span>{{ valor }}</span>
          <button
            @click="removerChipFiltro(campo)"
            class="ml-1 hover:bg-(--color-pmro) hover:text-white transition-colors"
          >
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <div class="md:col-span-2">
          <label class="block text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
            Buscar
          </label>
          <input
            v-model="busca"
            type="text"
            placeholder="Nome, SEI ou Código SISEG..."
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 text-sm bg-(--color-background) focus:outline-none focus:ring-1 focus:ring-(--color-pmro) focus:border-(--color-pmro)"
          />
        </div>
        <div>
          <label class="block text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
            CRP
          </label>
          <select
            v-model="filtroCRP"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 text-sm bg-(--color-background) focus:outline-none focus:ring-1 focus:ring-(--color-pmro) focus:border-(--color-pmro)"
          >
            <option value="">Todos</option>
            <option v-for="c in crpsUnicos" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
            Policiamento Empregado
          </label>
          <select
            v-model="filtroPoliciamento"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 text-sm bg-(--color-background) focus:outline-none focus:ring-1 focus:ring-(--color-pmro) focus:border-(--color-pmro)"
          >
            <option value="">Todos</option>
            <option v-for="t in tiposRecursoUnicos" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
            Tipo Recurso
          </label>
          <select
            v-model="filtroTipoRecurso"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 text-sm bg-(--color-background) focus:outline-none focus:ring-1 focus:ring-(--color-pmro) focus:border-(--color-pmro)"
          >
            <option value="">Todos</option>
            <option v-for="r in recursosUnicos" :key="r" :value="r">{{ r }}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
            Área
          </label>
          <select
            v-model="filtroArea"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 text-sm bg-(--color-background) focus:outline-none focus:ring-1 focus:ring-(--color-pmro) focus:border-(--color-pmro)"
          >
            <option value="">Todas</option>
            <option v-for="a in areasUnicas" :key="a" :value="a">{{ a }}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
            Município/Distrito
          </label>
          <select
            v-model="filtroMunicipio"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 text-sm bg-(--color-background) focus:outline-none focus:ring-1 focus:ring-(--color-pmro) focus:border-(--color-pmro)"
          >
            <option value="">Todos</option>
            <option v-for="m in municipiosUnicos" :key="m" :value="m">{{ m }}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
            Orgão Demandante
          </label>
          <select
            v-model="filtroOrgao"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 text-sm bg-(--color-background) focus:outline-none focus:ring-1 focus:ring-(--color-pmro) focus:border-(--color-pmro)"
          >
            <option value="">Todos</option>
            <option v-for="o in orgaosUnicos" :key="o" :value="o">{{ o }}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
            BPMs
          </label>
          <select
            v-model="filtroOrganizacao"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 text-sm bg-(--color-background) focus:outline-none focus:ring-1 focus:ring-(--color-pmro) focus:border-(--color-pmro)"
          >
            <option value="">Todos</option>
            <option v-for="o in organizacoesUnicas" :key="o" :value="o">{{ o }}</option>
          </select>
        </div>
      </div>
    </div>

    <div class="card p-5 rounded-xl border border-(--color-border-subtle) bg-(--color-surface)">
      <MapaOperacoes
        :operacoes="operacoesFiltradas"
        :municipio-filtrado="filtroMunicipio"
        @filtrar-municipio="filtroMunicipio = $event"
      />
    </div>

    <div class="card overflow-hidden rounded-xl border border-(--color-border-subtle) bg-(--color-surface)">
      <div class="px-5 py-4 border-b border-(--color-border-subtle) bg-(--color-surface)/50 flex items-center justify-between">
        <div class="flex items-center gap-3">
          <div class="w-8 h-8 rounded-lg bg-(--color-pmro)/10 flex items-center justify-center text-(--color-pmro)">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4"
              />
            </svg>
          </div>
          <h3 class="text-sm font-semibold text-(--color-text-primary) tracking-tight">
            Detalhamento de Operações
          </h3>
          <span class="ml-auto inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-(--color-background) text-(--color-text-muted) text-xs">
            <span class="w-2 h-2 rounded-full bg-(--color-pmro-blue)"></span>
            {{ operacoesFiltradas.length }} registro{{ operacoesFiltradas.length !== 1 ? 's' : '' }}
          </span>
        </div>
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm">
          <thead>
            <tr class="bg-(--color-surface-elevated)/50 border-b border-(--color-border-subtle)">
              <th class="px-4 py-3 text-left text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider">
                Data Início
              </th>
              <th class="px-4 py-3 text-left text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider">
                Dias
              </th>
              <th class="px-4 py-3 text-left text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider">
                Operação
              </th>
              <th class="px-4 py-3 text-left text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider">
                Município/Distrito
              </th>
              <th class="px-4 py-3 text-left text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider">
                Tipo
              </th>
              <th class="px-4 py-3 text-left text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider">
                Área
              </th>
              <th class="px-4 py-3 text-left text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider">
                Órgão
              </th>
              <th class="px-4 py-3 text-right text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider">
                Efetivo
              </th>
              <th class="px-4 py-3 text-right text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider">
                Viaturas
              </th>
              <th class="px-4 py-3 text-right text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider">
                Recurso Empregado
              </th>
              <th class="px-4 py-3 text-right text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider">
                Status
              </th>
              <th class="px-4 py-3 text-right text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider">
                Ações
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-(--color-border-subtle)">
            <tr
              v-for="op in operacoesPaginadas"
              :key="op.id"
              class="hover:bg-(--color-surface-elevated) transition-colors group"
            >
              <td class="px-4 py-4 text-(--color-text-secondary) whitespace-nowrap">
                {{ formatDate(op.diaInicio) }}
              </td>
              <td class="px-4 py-4 text-(--color-text-secondary) text-right whitespace-nowrap">
                {{ op.totalDias }}
              </td>
              <td class="px-4 py-4">
                <router-link
                  :to="`/operacoes/${op.id}`"
                  class="text-(--color-text-primary) font-medium hover:text-(--color-pmro) transition-colors"
                >
                  {{ op.nomeOperacaoApoio }}
                </router-link>
              </td>
              <td class="px-4 py-4 text-(--color-text-secondary) whitespace-nowrap">
                <span class="inline-flex items-center gap-1">
                  <svg class="w-3 h-3 text-(--color-text-muted)" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {{ op.municipio || "-" }}
                </span>
              </td>
              <td class="px-4 py-4 text-(--color-text-secondary) whitespace-nowrap">
                <span
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-(--color-background) text-(--color-text-muted) text-[10px] border border-(--color-border)"
                >
                  {{ op.empregoPoliciciamento || "-" }}
                </span>
              </td>
              <td class="px-4 py-4 text-(--color-text-secondary) whitespace-nowrap">
                {{ op.area || "-" }}
              </td>
              <td class="px-4 py-4 text-(--color-text-secondary) whitespace-nowrap">
                {{ op.orgaoDemandante || "-" }}
              </td>
              <td class="px-4 py-4 text-right text-(--color-text-primary) font-medium whitespace-nowrap">
                {{ op.qtdeEfetivo }}
              </td>
              <td class="px-4 py-4 text-right text-(--color-text-secondary) font-medium whitespace-nowrap">
                {{ op.qtdeViaturas }}
              </td>
              <td class="px-4 py-4 text-right text-(--color-pmro-gold) font-medium">
                {{ formatCurrency(op.recursoFinanceiroEmpregado) }}
              </td>
              <td class="px-4 py-4 text-right">
                <span
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-(--color-pmro-blue)/10 text-(--color-pmro-blue) text-[10px] font-semibold border border-(--color-pmro-blue)/20"
                >
                  Aprovado
                </span>
              </td>
              <td class="px-4 py-4 text-right">
                <router-link
                  :to="`/operacoes/${op.id}`"
                  class="text-(--color-pmro) hover:text-(--color-pmro) inline-flex items-center justify-center w-8 h-8 rounded-lg hover:bg-(--color-pmro)/5 transition-colors"
                >
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                    <path
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="2"
                      d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                    />
                  </svg>
                </router-link>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="operacoesFiltradas.length === 0" class="py-16 text-center">
        <div class="w-16 h-16 rounded-full bg-(--color-background) flex items-center justify-center mx-auto mb-4 text-(--color-text-muted)">
          <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 11l3-3m0 0l3 3m-3-3v12m0 0l-3 3m3-3l-3 3" />
          </svg>
        </div>
        <h3 class="text-lg font-semibold text-(--color-text-primary) mb-2">
          Nenhuma operação encontrada
        </h3>
        <p class="text-(--color-text-muted) mb-6 max-w-sm mx-auto">
          Ajuste os filtros selecionados ou clique em "Limpar tudo" para exibir
          todos os registros disponíveis.
        </p>
        <button
          @click="limparFiltros"
          :disabled="!temFiltroAtivo"
          class="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-(--color-pmro) text-white text-sm font-semibold hover:bg-(--color-pmro)/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          Limpar tudo
        </button>
      </div>
      <div v-else class="flex items-center justify-between px-5 py-4 border-t border-(--color-border-subtle) bg-(--color-surface)/50">
        <div class="text-sm text-(--color-text-muted)">
          Mostrando{" "}
          <span class="font-medium text-(--color-text-primary)">
            {{ (paginaAtual - 1) * itensPorPagina + 1 }}
          </span>{" "}
          -{" "}
          <span class="font-medium text-(--color-text-primary)">
            {{ Math.min(paginaAtual * itensPorPagina, operacoesFiltradas.length) }}
          </span>{" "}
          de{" "}
          <span class="font-medium text-(--color-text-primary)">
            {{ operacoesFiltradas.length }}
          </span>
          operações
        </div>
        <div class="flex items-center gap-1">
          <button
            @click="irParaPagina(paginaAtual - 1)"
            :disabled="paginaAtual === 1"
            class="px-3 py-2 text-sm rounded-lg border border-(--color-border) bg-(--color-background) text-(--color-text-secondary) hover:bg-(--color-surface-elevated) hover:text-(--color-text-primary) disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Anterior
          </button>
          <template v-for="pagina in totalPaginas" :key="pagina">
            <button
              v-if="
                pagina === 1 ||
                pagina === totalPaginas ||
                (pagina >= paginaAtual - 1 && pagina <= paginaAtual + 1)
              "
              @click="irParaPagina(pagina)"
              :class="
                paginaAtual === pagina
                  ? 'bg-(--color-pmro) text-white shadow-sm'
                  : 'bg-(--color-background) text-(--color-text-secondary) hover:bg-(--color-surface-elevated)'
              "
              class="w-8 h-8 flex items-center justify-center rounded-lg text-sm font-medium border border-(--color-border) transition-colors"
            >
              {{ pagina }}
            </button>
            <span
              v-else-if="pagina === paginaAtual - 2 || pagina === paginaAtual + 2"
              class="px-1 text-(--color-text-muted) text-sm"
              >...</span
            >
          </template>
          <button
            @click="irParaPagina(paginaAtual + 1)"
            :disabled="paginaAtual === totalPaginas"
            class="px-3 py-2 text-sm rounded-lg border border-(--color-border) bg-(--color-background) text-(--color-text-secondary) hover:bg-(--color-surface-elevated) hover:text-(--color-text-primary) disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Próxima
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
