<script setup lang="ts">
import { ref, computed, watch } from "vue";
import { useRouter } from "vue-router";
import { useOperacaoStore } from "@/stores/operacao";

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
      op.nomeOperacaoApoio.toLowerCase().includes(buscaLower) ||
      op.numeroSei.toLowerCase().includes(buscaLower) ||
      op.codOperacaoSiseg.toLowerCase().includes(buscaLower);

    const matchesStatus = !filtroStatus.value || op.status === filtroStatus.value;
    const matchesMunicipio =
      !filtroMunicipio.value ||
      (op.municipio && op.municipio.toLowerCase().includes(filtroMunicipio.value.toLowerCase()));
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
  const municipiosDasOperacoes = [
    ...new Set(store.operacoesReais.map((op) => op.municipio).filter((m) => m)),
  ];
  return municipiosDasOperacoes.sort((a, b) => a.localeCompare(b, "pt-BR"));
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
    <div class="flex items-center justify-between">
      <div>
        <h1 class="text-2xl font-bold text-(--color-text-primary)">Operações</h1>
        <p class="text-(--color-text-muted)">Lista de todas as operações cadastradas</p>
      </div>
    </div>

    <div class="card card-hover p-4">
      <div class="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div class="md:col-span-2">
          <label class="block text-sm font-medium text-(--color-text-secondary) mb-1">Buscar</label>
          <input
            v-model="busca"
            type="text"
            placeholder="Nome, SEI ou Código SISEG..."
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-(--color-pmro)/20 focus:border-(--color-pmro)"
          />
        </div>
        <div>
          <label class="block text-sm font-medium text-(--color-text-secondary) mb-1">CRP</label>
          <select
            v-model="filtroCRP"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-(--color-pmro)/20 focus:border-(--color-pmro)"
          >
            <option value="">Todos</option>
            <option v-for="c in crpsUnicos" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-(--color-text-secondary) mb-1">Policiamento Empregado</label>
          <select
            v-model="filtroPoliciamento"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-(--color-pmro)/20 focus:border-(--color-pmro)"
          >
            <option value="">Todos</option>
            <option v-for="t in tiposRecursoUnicos" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-(--color-text-secondary) mb-1">Tipo Recurso</label>
          <select
            v-model="filtroTipoRecurso"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-(--color-pmro)/20 focus:border-(--color-pmro)"
          >
            <option value="">Todos</option>
            <option v-for="r in recursosUnicos" :key="r" :value="r">{{ r }}</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-(--color-text-secondary) mb-1">Área</label>
          <select
            v-model="filtroArea"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-(--color-pmro)/20 focus:border-(--color-pmro)"
          >
            <option value="">Todas</option>
            <option v-for="a in areasUnicas" :key="a" :value="a">{{ a }}</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-(--color-text-secondary) mb-1">Município/Distrito</label>
          <select
            v-model="filtroMunicipio"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-(--color-pmro)/20 focus:border-(--color-pmro)"
          >
            <option value="">Todos</option>
            <option v-for="m in municipiosUnicos" :key="m" :value="m">{{ m }}</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-(--color-text-secondary) mb-1">Orgão Demandante</label>
          <select
            v-model="filtroOrgao"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-(--color-pmro)/20 focus:border-(--color-pmro)"
          >
            <option value="">Todos</option>
            <option v-for="o in orgaosUnicos" :key="o" :value="o">{{ o }}</option>
          </select>
        </div>
        <div>
          <label class="block text-sm font-medium text-(--color-text-secondary) mb-1">BPMs</label>
          <select
            v-model="filtroOrganizacao"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-(--color-pmro)/20 focus:border-(--color-pmro)"
          >
            <option value="">Todos</option>
            <option v-for="o in organizacoesUnicas" :key="o" :value="o">{{ o }}</option>
          </select>
        </div>
      </div>
      <div class="mt-4 flex justify-end">
        <button @click="limparFiltros" class="text-(--color-text-muted) hover:text-(--color-text-secondary) text-sm">
          Limpar filtros
        </button>
      </div>
    </div>

    <div class="card p-4">
      <MapaOperacoes
        :operacoes="operacoesFiltradas"
        :municipio-filtrado="filtroMunicipio"
        @filtrar-municipio="filtroMunicipio = $event"
      />
    </div>

    <div class="card overflow-hidden">
      <div class="px-4 py-3 border-b border-(--color-border-subtle) bg-(--color-surface)/50">
        <h3 class="text-lg font-semibold text-(--color-text-primary)">Detalhamento de Operações</h3>
      </div>
      <div class="table-container !border-0 !rounded-none !shadow-none">
        <table class="custom-table">
          <thead>
            <tr>
              <th>DATA INÍCIO</th>
              <th>DIAS</th>
              <th>OPERAÇÃO</th>
              <th>MUNICÍPIO/DISTRITO</th>
              <th>TIPO</th>
              <th>ÁREA</th>
              <th>ÓRGÃO</th>
              <th>EFETIVO</th>
              <th>VIATURAS</th>
              <th>VALOR/DIA</th>
              <th>VALOR/PESSOA</th>
              <th>R$/DIA/PESSOA</th>
              <th>RECURSO EMPREGADO</th>
              <th>CRP</th>
              <th>BPM</th>
              <th>AÇÕES</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="op in operacoesPaginadas" :key="op.id">
              <td>{{ formatDate(op.diaInicio) }}</td>
              <td>{{ op.totalDias }}</td>
              <td>
                <router-link
                  :to="`/operacoes/${op.id}`"
                  class="text-(--color-pmro) hover:underline font-medium"
                >
                  {{ op.nomeOperacaoApoio }}
                </router-link>
              </td>
              <td class="text-(--color-text-secondary)">{{ op.municipio || "-" }}</td>
              <td class="text-(--color-text-secondary)">{{ op.empregoPoliciciamento || "-" }}</td>
              <td class="text-(--color-text-secondary)">{{ op.area || "-" }}</td>
              <td class="text-(--color-text-secondary)">{{ op.orgaoDemandante || "-" }}</td>
              <td class="text-(--color-text-secondary)">{{ op.qtdeEfetivo }}</td>
              <td class="text-(--color-text-secondary)">{{ op.qtdeViaturas }}</td>
              <td class="text-(--color-pmro-blue) font-medium">
                {{ formatCurrency(calcularIndicadores(op).valorPorDia) }}
              </td>
              <td class="text-(--color-pmro-accent) font-medium">
                {{ formatCurrency(calcularIndicadores(op).valorPorPessoa) }}
              </td>
              <td class="text-(--color-pmro-gold) font-medium">
                {{ formatCurrency(calcularIndicadores(op).valorPorPessoaPorDia) }}
              </td>
              <td class="text-(--color-text-secondary)">
                {{ formatCurrency(op.recursoFinanceiroEmpregado) }}
              </td>
              <td class="text-(--color-text-secondary)">
                {{ op.comandoRegional || op.crp || "-" }}
              </td>
              <td class="text-(--color-text-secondary)">
                {{ op.organizacaoPolicialMilitar || "-" }}
              </td>
              <td>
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
      <div v-if="operacoesFiltradas.length === 0" class="py-12 text-center text-(--color-text-muted)">
        Nenhuma operação encontrada com os filtros selecionados.
      </div>
      <div v-else class="flex items-center justify-between px-4 py-3 border-t border-(--color-border-subtle)">
        <div class="text-sm text-(--color-text-muted)">
          Mostrando {{ (paginaAtual - 1) * itensPorPagina + 1 }} -
          {{ Math.min(paginaAtual * itensPorPagina, operacoesFiltradas.length) }} de
          {{ operacoesFiltradas.length }} operações
        </div>
        <div class="flex items-center gap-1">
          <button
            @click="irParaPagina(paginaAtual - 1)"
            :disabled="paginaAtual === 1"
            class="px-3 py-1 text-sm rounded-lg border border-(--color-border) hover:bg-(--color-surface-elevated) disabled:opacity-50 disabled:cursor-not-allowed"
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
                  ? 'bg-(--color-pmro) text-white'
                  : 'text-(--color-text-secondary) hover:bg-(--color-surface-elevated)'
              "
              class="px-3 py-1 text-sm rounded-lg border border-(--color-border)"
            >
              {{ pagina }}
            </button>
            <span
              v-else-if="pagina === paginaAtual - 2 || pagina === paginaAtual + 2"
              class="px-1 text-(--color-text-muted)"
              >...</span
            >
          </template>
          <button
            @click="irParaPagina(paginaAtual + 1)"
            :disabled="paginaAtual === totalPaginas"
            class="px-3 py-1 text-sm rounded-lg border border-(--color-border) hover:bg-(--color-surface-elevated) disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Próxima
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
