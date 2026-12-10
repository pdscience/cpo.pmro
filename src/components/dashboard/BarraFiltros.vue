<script setup lang="ts">
import { computed } from "vue";
import type { FiltrosDashboard } from "@/types";
import { FILTROS_VAZIOS } from "@/utils/dashboard";

type ChaveTexto = "crp" | "municipio" | "area" | "busca";

const props = withDefaults(
  defineProps<{
    filtros: FiltrosDashboard;
    anos: number[];
    crps: string[];
    municipios: string[];
    areas: string[];
    totalResultados: number;
    carregando?: boolean;
  }>(),
  { carregando: false },
);

const emit = defineEmits<{ "update:filtros": [filtros: FiltrosDashboard] }>();

const CLASSE_CAMPO =
  "mt-1 rounded-lg border border-(--color-border) bg-(--color-surface) px-3 py-2 text-sm text-(--color-text-primary) outline-none transition-colors focus:border-(--color-pmro-blue) focus:ring-2 focus:ring-(--color-pmro-blue)/20";

const atualizar = (mudanca: Partial<FiltrosDashboard>) => {
  emit("update:filtros", { ...props.filtros, ...mudanca });
};

const valorDoSelect = (evento: Event) =>
  (evento.target as HTMLSelectElement).value;

const aoSelecionarAno = (evento: Event) => {
  const valor = valorDoSelect(evento);
  atualizar({ ano: valor === "" ? null : Number(valor) });
};

const aoSelecionar = (campo: ChaveTexto, evento: Event) => {
  atualizar({ [campo]: valorDoSelect(evento) } as Partial<FiltrosDashboard>);
};

const aoBuscar = (evento: Event) => {
  atualizar({ busca: (evento.target as HTMLInputElement).value });
};

const chips = computed(() => {
  const itens: { campo: ChaveTexto; rotulo: string; valor: string }[] = [];
  if (props.filtros.crp) {
    itens.push({ campo: "crp", rotulo: "CRP", valor: props.filtros.crp });
  }
  if (props.filtros.municipio) {
    itens.push({
      campo: "municipio",
      rotulo: "Município",
      valor: props.filtros.municipio,
    });
  }
  if (props.filtros.area) {
    itens.push({ campo: "area", rotulo: "Área", valor: props.filtros.area });
  }
  if (props.filtros.busca) {
    itens.push({ campo: "busca", rotulo: "Busca", valor: props.filtros.busca });
  }
  return itens;
});

const remover = (campo: ChaveTexto) => {
  const proximo = { ...props.filtros };
  proximo[campo] = "";
  emit("update:filtros", proximo);
};

const limpar = () => {
  emit("update:filtros", { ...FILTROS_VAZIOS, ano: props.filtros.ano });
};
</script>

<template>
  <div class="card p-4" :aria-busy="carregando">
    <div class="flex flex-wrap items-end gap-3">
      <label class="flex min-w-36 flex-col text-xs font-medium text-(--color-text-muted)">
        Ano
        <select
          data-filtro="ano"
          :value="filtros.ano ?? ''"
          :disabled="carregando"
          :class="CLASSE_CAMPO"
          @change="aoSelecionarAno"
        >
          <option value="">Todos os anos</option>
          <option v-for="ano in anos" :key="ano" :value="ano">{{ ano }}</option>
        </select>
      </label>

      <label class="flex min-w-36 flex-col text-xs font-medium text-(--color-text-muted)">
        CRP
        <select
          data-filtro="crp"
          :value="filtros.crp"
          :disabled="carregando"
          :class="CLASSE_CAMPO"
          @change="aoSelecionar('crp', $event)"
        >
          <option value="">Todos</option>
          <option v-for="crp in crps" :key="crp" :value="crp">{{ crp }}</option>
        </select>
      </label>

      <label class="flex min-w-44 flex-col text-xs font-medium text-(--color-text-muted)">
        Município
        <select
          data-filtro="municipio"
          :value="filtros.municipio"
          :disabled="carregando"
          :class="CLASSE_CAMPO"
          @change="aoSelecionar('municipio', $event)"
        >
          <option value="">Todos</option>
          <option
            v-if="filtros.municipio && !municipios.includes(filtros.municipio)"
            :value="filtros.municipio"
          >
            {{ filtros.municipio }}
          </option>
          <option v-for="municipio in municipios" :key="municipio" :value="municipio">
            {{ municipio }}
          </option>
        </select>
      </label>

      <label class="flex min-w-32 flex-col text-xs font-medium text-(--color-text-muted)">
        Área
        <select
          data-filtro="area"
          :value="filtros.area"
          :disabled="carregando"
          :class="CLASSE_CAMPO"
          @change="aoSelecionar('area', $event)"
        >
          <option value="">Todas</option>
          <option v-for="area in areas" :key="area" :value="area">{{ area }}</option>
        </select>
      </label>

      <label
        class="flex min-w-56 flex-1 flex-col text-xs font-medium text-(--color-text-muted)"
      >
        Busca
        <input
          data-busca
          type="search"
          :value="filtros.busca"
          :disabled="carregando"
          :class="CLASSE_CAMPO"
          placeholder="Operação, município, SEI ou órgão"
          @input="aoBuscar"
        />
      </label>

      <div class="ml-auto flex items-center gap-3">
        <span class="text-xs whitespace-nowrap text-(--color-text-muted)">
          {{ totalResultados }}
          {{ totalResultados === 1 ? "resultado" : "resultados" }}
        </span>
        <button
          type="button"
          data-acao="limpar"
          class="rounded-lg border border-(--color-border) px-3 py-2 text-sm font-medium text-(--color-text-secondary) transition-colors hover:border-(--color-pmro-blue) hover:text-(--color-pmro-blue)"
          @click="limpar"
        >
          Limpar filtros
        </button>
      </div>
    </div>

    <div v-if="chips.length" class="mt-3 flex flex-wrap gap-2">
      <button
        v-for="chip in chips"
        :key="chip.campo"
        type="button"
        :data-chip="chip.campo"
        class="inline-flex items-center gap-1.5 rounded-full bg-(--color-pmro-blue)/10 px-3 py-1 text-xs font-medium text-(--color-pmro-blue) transition-colors hover:bg-(--color-pmro-blue)/20"
        @click="remover(chip.campo)"
      >
        <span class="font-semibold">{{ chip.rotulo }}:</span>
        <span class="max-w-44 truncate">{{ chip.valor }}</span>
        <span aria-hidden="true">×</span>
        <span class="sr-only">Remover filtro</span>
      </button>
    </div>
  </div>
</template>
