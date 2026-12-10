<script setup lang="ts">
import { computed } from "vue";
import type { ItemRanking } from "@/types";
import { formatarNumero } from "@/utils/dashboard";

const props = withDefaults(
  defineProps<{
    titulo: string;
    itens: ItemRanking[];
    mostrarEfetivo?: boolean;
    clicavel?: boolean;
    vazio?: string;
  }>(),
  {
    mostrarEfetivo: false,
    clicavel: false,
  },
);

const emit = defineEmits<{ selecionar: [chave: string] }>();

const maximo = computed(() =>
  Math.max(...props.itens.map((item) => item.quantidade), 1),
);

const largura = (item: ItemRanking) =>
  `${(item.quantidade / maximo.value) * 100}%`;

const selecionar = (chave: string) => {
  if (props.clicavel) emit("selecionar", chave);
};
</script>

<template>
  <div>
    <h3 class="text-sm font-semibold text-(--color-text-primary)">
      {{ titulo }}
    </h3>

    <p v-if="!itens.length" class="mt-3 text-sm text-(--color-text-muted)">
      {{ vazio || "Sem dados" }}
    </p>

    <ul v-else class="mt-3 space-y-2.5">
      <li v-for="item in itens" :key="item.chave">
        <component
          :is="clicavel ? 'button' : 'div'"
          :type="clicavel ? 'button' : undefined"
          data-item-ranking
          class="w-full text-left"
          :class="
            clicavel
              ? 'cursor-pointer rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-pmro-blue)'
              : ''
          "
          @click="selecionar(item.chave)"
        >
          <div class="flex items-center justify-between gap-2 text-xs">
            <span
              class="truncate text-(--color-text-secondary)"
              :title="item.chave"
            >
              {{ item.chave }}
            </span>
            <span class="shrink-0 font-semibold text-(--color-text-primary) tabular-nums">
              {{ item.quantidade }}
            </span>
          </div>

          <div class="mt-1 h-2 overflow-hidden rounded-full bg-(--color-surface-elevated)">
            <div
              class="h-full rounded-full"
              :style="{
                width: largura(item),
                background:
                  'linear-gradient(90deg, var(--color-pmro), var(--color-pmro-blue))',
              }"
            ></div>
          </div>

          <p
            v-if="mostrarEfetivo && item.efetivo"
            class="mt-0.5 text-[11px] text-(--color-text-muted)"
          >
            {{ formatarNumero(item.efetivo) }} empregados
          </p>
        </component>
      </li>
    </ul>
  </div>
</template>
