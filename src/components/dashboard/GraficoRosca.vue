<script setup lang="ts">
import { computed } from "vue";
import { formatarNumero } from "@/utils/dashboard";

interface Segmento {
  rotulo: string;
  valor: number;
  cor: string;
}

const props = defineProps<{
  segmentos: Segmento[];
  titulo?: string;
}>();

const total = computed(() =>
  props.segmentos.reduce(
    (soma, segmento) => soma + Math.max(segmento.valor, 0),
    0,
  ),
);

const fatias = computed(() => {
  let deslocamento = 0;

  return props.segmentos.map((segmento) => {
    const valor = Math.max(segmento.valor, 0);
    const percentual =
      total.value > 0 ? Math.round((valor / total.value) * 100) : 0;
    const fatia = { ...segmento, valor, percentual, deslocamento };
    deslocamento += percentual;
    return fatia;
  });
});
</script>

<template>
  <div class="card p-6">
    <h2 class="text-lg font-semibold text-(--color-text-primary)">
      {{ titulo || "Operações por área" }}
    </h2>

    <p v-if="total === 0" class="mt-6 text-sm text-(--color-text-muted)">
      Sem dados
    </p>

    <div v-else class="mt-4 flex flex-col items-center gap-6 sm:flex-row">
      <svg
        viewBox="0 0 42 42"
        class="h-40 w-40 shrink-0"
        role="img"
        aria-label="Distribuição percentual por área"
      >
        <circle
          cx="21"
          cy="21"
          r="15.9155"
          fill="none"
          stroke="var(--color-surface-elevated)"
          stroke-width="6"
        />
        <circle
          v-for="fatia in fatias"
          :key="fatia.rotulo"
          cx="21"
          cy="21"
          r="15.9155"
          fill="none"
          :stroke="fatia.cor"
          stroke-width="6"
          pathLength="100"
          :stroke-dasharray="`${fatia.percentual} ${100 - fatia.percentual}`"
          :stroke-dashoffset="-fatia.deslocamento"
          transform="rotate(-90 21 21)"
        />
        <text
          x="21"
          y="21"
          text-anchor="middle"
          style="
            fill: var(--color-text-primary);
            font-size: 6px;
            font-weight: 700;
          "
        >
          {{ formatarNumero(total) }}
        </text>
        <text
          x="21"
          y="26"
          text-anchor="middle"
          style="fill: var(--color-text-muted); font-size: 2.8px"
        >
          operações
        </text>
      </svg>

      <ul class="w-full space-y-3">
        <li
          v-for="fatia in fatias"
          :key="fatia.rotulo"
          class="flex items-center justify-between gap-3 text-sm"
        >
          <span class="flex min-w-0 items-center gap-2">
            <span
              class="h-2.5 w-2.5 shrink-0 rounded-full"
              :style="{ background: fatia.cor }"
            ></span>
            <span class="truncate text-(--color-text-secondary)">
              {{ fatia.rotulo }}
            </span>
          </span>
          <span class="shrink-0 font-semibold text-(--color-text-primary) tabular-nums">
            {{ formatarNumero(fatia.valor) }}
            <span class="text-xs font-normal text-(--color-text-muted)">
              ({{ fatia.percentual }}%)
            </span>
          </span>
        </li>
      </ul>
    </div>
  </div>
</template>
