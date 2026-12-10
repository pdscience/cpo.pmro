<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { formatarNumero } from "@/utils/dashboard";

const props = defineProps<{
  dados: { mes: string; total: number }[];
  titulo?: string;
}>();

const NOMES_MESES: Record<string, string> = {
  Jan: "Janeiro",
  Fev: "Fevereiro",
  Mar: "Março",
  Abr: "Abril",
  Mai: "Maio",
  Jun: "Junho",
  Jul: "Julho",
  Ago: "Agosto",
  Set: "Setembro",
  Out: "Outubro",
  Nov: "Novembro",
  Dez: "Dezembro",
};

const LARGURA = 640;
const ALTURA = 220;
const MARGEM = { topo: 18, direita: 16, baixo: 30, esquerda: 36 };

const larguraArea = LARGURA - MARGEM.esquerda - MARGEM.direita;
const alturaArea = ALTURA - MARGEM.topo - MARGEM.baixo;

const temDados = computed(() => props.dados.some((item) => item.total > 0));
const maximo = computed(() =>
  Math.max(...props.dados.map((item) => item.total), 1),
);
const totalGeral = computed(() =>
  props.dados.reduce((s, item) => s + item.total, 0),
);
const mediaMensal = computed(() =>
  Math.round(totalGeral.value / props.dados.length),
);
const mesMaior = computed(() => {
  if (!props.dados.length) return null;
  return props.dados.reduce<{ mes: string; total: number } | null>(
    (a, b) => (b.total > (a?.total ?? -1) ? b : a),
    null,
  )!;
});
const mesMenor = computed(() => {
  if (!props.dados.length) return null;
  return props.dados.reduce<{ mes: string; total: number } | null>(
    (a, b) => (b.total < (a?.total ?? Infinity) ? b : a),
    null,
  )!;
});

const pontos = computed(() =>
  props.dados.map((item, indice) => {
    const x =
      MARGEM.esquerda +
      (props.dados.length > 1
        ? (indice / (props.dados.length - 1)) * larguraArea
        : larguraArea / 2);
    const y = MARGEM.topo + (1 - item.total / maximo.value) * alturaArea;
    return { ...item, x, y };
  }),
);

const linha = computed(() =>
  pontos.value.map((ponto) => `${ponto.x},${ponto.y}`).join(" "),
);

const area = computed(() => {
  const base = MARGEM.topo + alturaArea;
  const primeiro = pontos.value[0];
  const ultimo = pontos.value[pontos.value.length - 1];
  if (!primeiro || !ultimo) return "";

  const caminho = pontos.value
    .map((ponto) => `${ponto.x} ${ponto.y}`)
    .join(" L ");

  return `M ${primeiro.x} ${base} L ${caminho} L ${ultimo.x} ${base} Z`;
});

const grades = computed(() =>
  [0, 0.5, 1].map((fracao) => ({
    valor: maximo.value * fracao,
    y: MARGEM.topo + (1 - fracao) * alturaArea,
  })),
);

// Popup/modal de detalhe do mês
const popupVisivel = ref(false);
const popupMes = ref("");
const popupTotal = ref(0);
const popupX = ref(0);
const popupY = ref(0);
const janelaLargura = ref(window.innerWidth);

function atualizarJanela() {
  janelaLargura.value = window.innerWidth;
}

onMounted(() => {
  window.addEventListener("resize", atualizarJanela);
});

onUnmounted(() => {
  window.removeEventListener("resize", atualizarJanela);
});

function abrirPopup(
  mes: string,
  total: number,
  clientX: number,
  clientY: number,
) {
  popupMes.value = mes;
  popupTotal.value = total;
  popupX.value = clientX;
  popupY.value = clientY;
  popupVisivel.value = true;
}

function fecharPopup() {
  popupVisivel.value = false;
}
</script>

<template>
  <div class="card p-6 relative">
    <div class="flex items-center justify-between mb-3">
      <h2 class="text-lg font-semibold text-(--color-text-primary)">
        {{ titulo || "Evolução mensal de operações" }}
      </h2>
      <div class="flex items-center gap-2 text-xs text-(--color-text-muted)">
        <span>Média mensal:</span>
        <span class="font-semibold text-(--color-pmro-blue)">
          {{ formatarNumero(mediaMensal) }}
        </span>
      </div>
    </div>

    <p v-if="!temDados" class="mt-6 text-sm text-(--color-text-muted)">
      Sem dados para exibir.
    </p>

    <svg
      v-else
      :viewBox="`0 0 ${LARGURA} ${ALTURA}`"
      class="mt-2 h-52 w-full cursor-pointer"
      role="img"
      :aria-label="`Evolução mensal das operações - ${props.titulo || ''}`"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <linearGradient id="gradArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--color-pmro-blue)" stop-opacity="0.15" />
          <stop offset="100%" stop-color="var(--color-pmro-blue)" stop-opacity="0.02" />
        </linearGradient>
      </defs>

      <g v-for="grade in grades" :key="grade.y">
        <line
          :x1="MARGEM.esquerda"
          :x2="LARGURA - MARGEM.direita"
          :y1="grade.y"
          :y2="grade.y"
          stroke="var(--color-border-subtle)"
          stroke-width="1"
        />
        <text
          :x="MARGEM.esquerda - 8"
          :y="grade.y + 3"
          text-anchor="end"
          style="fill: var(--color-text-muted); font-size: 10px"
        >
          {{ formatarNumero(grade.valor) }}
        </text>
      </g>

      <path :d="area" fill="url(#gradArea)" />
      <polyline
        :points="linha"
        fill="none"
        stroke="var(--color-pmro-blue)"
        stroke-width="2.5"
        stroke-linejoin="round"
        stroke-linecap="round"
      />

      <g
        v-for="ponto in pontos"
        :key="ponto.mes"
        @mouseenter="
          abrirPopup(
            ponto.mes,
            ponto.total,
            $event.clientX,
            $event.clientY,
          )
        "
        @mouseleave="fecharPopup"
        style="cursor: pointer"
      >
        <circle
          :cx="ponto.x"
          :cy="ponto.y"
          r="4"
          fill="var(--color-surface)"
          stroke="var(--color-pmro-blue)"
          stroke-width="2.5"
        >
          <title>{{ ponto.mes }}: {{ ponto.total }}</title>
        </circle>
        <animate
          attributeName="r"
          values="3.5;4.5;3.5"
          dur="0.2s"
          repeatCount="1"
          begin="indefinite"
        />
      </g>

      <text
        v-for="ponto in pontos"
        :key="`rotulo-${ponto.mes}`"
        :x="ponto.x"
        :y="ALTURA - 6"
        text-anchor="middle"
        style="fill: var(--color-text-muted); font-size: 10px; font-weight: 500"
      >
        {{ ponto.mes.slice(0, 3) }}
      </text>
    </svg>

    <!-- Popup detalhado do mês -->
    <div
      v-if="popupVisivel && mesMaior"
      class="fixed z-[60] pointer-events-none"
      :style="{ left: `${popupX}px`, top: `${popupY}px` }"
    >
      <div
        class="relative inline-block"
        :style="{ transform: `translate(${popupX < janelaLargura / 2 ? 12 : -160 - 12}px, -12px)` }"
      >
        <div class="bg-(--color-surface) border border-(--color-border) rounded-xl shadow-2xl p-4 min-w-[150px]">
          <div class="flex items-center justify-between mb-2">
            <span class="font-semibold text-(--color-text-primary) text-sm">
              {{ NOMES_MESES[popupMes] || popupMes }}
            </span>
            <span class="text-xs font-bold text-(--color-pmro-blue)">
              {{ formatarNumero(popupTotal) }}
            </span>
          </div>
          <div class="flex items-center gap-1 mt-1.5">
            <div class="w-1/2 h-1 rounded bg-(--color-border-subtle)" />
            <div class="w-1 h-full rounded bg-(--color-pmro-blue)" />
          </div>
          <p class="text-[10px] text-(--color-text-muted) mt-2">
            Operações registradas no mês
          </p>
        </div>
        <div class="absolute -bottom-1 left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-4 border-r-4 border-t-4 border-t-(--color-border) border-transparent border-b-transparent" />
      </div>
    </div>

    <!-- Resumo rápido abaixo do gráfico -->
    <div v-if="temDados && mesMaior && mesMenor" class="mt-4 grid grid-cols-2 gap-3">
      <div class="p-2.5 rounded-lg bg-(--color-surface-elevated)/50 border border-(--color-border-subtle)">
        <p class="text-[10px] text-(--color-text-muted) uppercase tracking-wider mb-1">
          Maior mês
        </p>
        <div class="flex items-baseline gap-1">
          <span class="text-sm font-semibold text-(--color-text-primary)">
            {{ NOMES_MESES[mesMaior.mes.slice(0, 3)] || mesMaior.mes }}
          </span>
          <span class="text-xs font-bold text-(--color-pmro-blue)">
            {{ formatarNumero(mesMaior.total) }}
          </span>
        </div>
      </div>
      <div class="p-2.5 rounded-lg bg-(--color-surface-elevated)/50 border border-(--color-border-subtle)">
        <p class="text-[10px] text-(--color-text-muted) uppercase tracking-wider mb-1">
          Menor mês
        </p>
        <div class="flex items-baseline gap-1">
          <span class="text-sm font-semibold text-(--color-text-primary)">
            {{ NOMES_MESES[mesMenor.mes.slice(0, 3)] || mesMenor.mes }}
          </span>
          <span class="text-xs font-bold text-(--color-pmro-blue)">
            {{ formatarNumero(mesMenor.total) }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>
