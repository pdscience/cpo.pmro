<script setup lang="ts">
import { computed } from "vue";
import { useContagemAnimada } from "@/composables/useContagemAnimada";
import { formatarMoeda, formatarNumero } from "@/utils/dashboard";

type Cor = "azul" | "verde" | "roxo" | "ouro" | "ciano" | "rosa";

const props = withDefaults(
  defineProps<{
    rotulo: string;
    valor: number;
    formato?: "moeda" | "numero" | "percentual";
    cor?: Cor;
    compacto?: boolean;
    progresso?: number;
  }>(),
  {
    formato: "numero",
    cor: "azul",
    compacto: false,
  },
);

const ICONES: Record<Cor, string> = {
  azul: "bg-(--color-pmro-blue)/10 text-(--color-pmro-blue)",
  verde: "bg-(--color-success)/10 text-(--color-success)",
  roxo: "bg-[#8b5cf6]/10 text-[#8b5cf6]",
  ouro: "bg-(--color-pmro-gold)/10 text-(--color-pmro-gold)",
  ciano: "bg-(--color-pmro-accent)/10 text-(--color-pmro-accent)",
  rosa: "bg-[#ec4899]/10 text-[#ec4899]",
};

const BARRAS: Record<Cor, string> = {
  azul: "bg-(--color-pmro-blue)",
  verde: "bg-(--color-success)",
  roxo: "bg-[#8b5cf6]",
  ouro: "bg-(--color-pmro-gold)",
  ciano: "bg-(--color-pmro-accent)",
  rosa: "bg-[#ec4899]",
};

const exibido = useContagemAnimada(() => props.valor);

const texto = computed(() => {
  if (props.formato === "moeda") return formatarMoeda(exibido.value);
  if (props.formato === "percentual") return `${formatarNumero(exibido.value, 1)}%`;
  return formatarNumero(exibido.value);
});

const larguraProgresso = computed(() =>
  Math.min(Math.max(props.progresso ?? 0, 0), 100),
);
</script>

<template>
  <div class="card" :class="compacto ? 'p-4' : 'p-5'">
    <div class="flex items-start justify-between gap-3">
      <div class="min-w-0">
        <p class="text-xs font-medium tracking-wide text-(--color-text-muted) uppercase">
          {{ rotulo }}
        </p>
        <p
          class="mt-1 font-bold text-(--color-text-primary) tabular-nums"
          :class="compacto ? 'text-xl' : 'text-2xl'"
        >
          {{ texto }}
        </p>
      </div>
      <div
        class="flex shrink-0 items-center justify-center rounded-lg"
        :class="[compacto ? 'h-10 w-10' : 'h-12 w-12', ICONES[cor]]"
        aria-hidden="true"
      >
        <slot name="icone" />
      </div>
    </div>

    <div
      v-if="progresso !== undefined"
      class="mt-3 h-1.5 overflow-hidden rounded-full bg-(--color-surface-elevated)"
    >
      <div
        data-progresso
        class="h-full rounded-full transition-all duration-500"
        :class="BARRAS[cor]"
        :style="{ width: `${larguraProgresso}%` }"
      ></div>
    </div>
  </div>
</template>
