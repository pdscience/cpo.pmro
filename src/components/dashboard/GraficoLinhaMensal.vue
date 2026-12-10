<script setup lang="ts">
import { computed } from "vue";
import { formatarNumero } from "@/utils/dashboard";

const props = defineProps<{
  dados: { mes: string; total: number }[];
  titulo?: string;
}>();

const LARGURA = 640;
const ALTURA = 220;
const MARGEM = { topo: 18, direita: 16, baixo: 30, esquerda: 36 };

const larguraArea = LARGURA - MARGEM.esquerda - MARGEM.direita;
const alturaArea = ALTURA - MARGEM.topo - MARGEM.baixo;

const temDados = computed(() => props.dados.some((item) => item.total > 0));
const maximo = computed(() =>
  Math.max(...props.dados.map((item) => item.total), 1),
);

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
</script>

<template>
  <div class="card p-6">
    <h2 class="text-lg font-semibold text-(--color-text-primary)">
      {{ titulo || "Operações por mês" }}
    </h2>

    <p v-if="!temDados" class="mt-6 text-sm text-(--color-text-muted)">
      Sem dados
    </p>

    <svg
      v-else
      :viewBox="`0 0 ${LARGURA} ${ALTURA}`"
      class="mt-4 h-52 w-full"
      role="img"
      aria-label="Evolução mensal das operações"
    >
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

      <path :d="area" fill="var(--color-pmro-blue)" opacity="0.12" />
      <polyline
        :points="linha"
        fill="none"
        stroke="var(--color-pmro-blue)"
        stroke-width="2"
        stroke-linejoin="round"
        stroke-linecap="round"
      />

      <circle
        v-for="ponto in pontos"
        :key="ponto.mes"
        :cx="ponto.x"
        :cy="ponto.y"
        r="3.5"
        fill="var(--color-surface)"
        stroke="var(--color-pmro-blue)"
        stroke-width="2"
      >
        <title>{{ ponto.mes }}: {{ ponto.total }}</title>
      </circle>

      <text
        v-for="ponto in pontos"
        :key="`rotulo-${ponto.mes}`"
        :x="ponto.x"
        :y="ALTURA - 8"
        text-anchor="middle"
        style="fill: var(--color-text-muted); font-size: 10px"
      >
        {{ ponto.mes.slice(0, 3) }}
      </text>
    </svg>
  </div>
</template>
