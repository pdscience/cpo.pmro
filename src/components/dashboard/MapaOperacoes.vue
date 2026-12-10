<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from "vue";
import type { FeatureCollection, Polygon } from "geojson";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

import malhaMunicipiosRO from "@/assets/municipios-ro.json";
import type { Operacao } from "@/types";
import {
  coordenadasMunicipiosRO,
  encontrarChaveMunicipio,
} from "@/utils/coordenadas";
import {
  agregarPorMunicipio,
  calcularRaio,
  estiloContorno,
} from "@/utils/mapaOperacoes";
import {
  escaparHtml,
  formatarNumero,
  normalizarTexto,
} from "@/utils/dashboard";

const props = withDefaults(
  defineProps<{
    operacoes: Operacao[];
    municipioFiltrado?: string;
  }>(),
  { municipioFiltrado: "" },
);

const emit = defineEmits<{ "filtrar-municipio": [municipio: string] }>();

const TILES = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const ATRIBUICAO =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> | Malha municipal: <a href="https://www.ibge.gov.br">IBGE</a>';

interface PropriedadesMunicipio {
  codigo: string;
  nome: string;
}

const malha = malhaMunicipiosRO as unknown as FeatureCollection<
  Polygon,
  PropriedadesMunicipio
>;

const municipiosOficiais = new Set(
  malha.features
    .map((feature) => encontrarChaveMunicipio(feature.properties.nome))
    .filter((chave): chave is string => Boolean(chave)),
);

const raiz = ref<HTMLElement | null>(null);
const mapContainer = ref<HTMLElement | null>(null);
const botaoExpandir = ref<HTMLButtonElement | null>(null);
const botaoFechar = ref<HTMLButtonElement | null>(null);

const expandido = ref(false);

let map: L.Map | null = null;
let camadaTiles: L.TileLayer | null = null;
let camadaContornos: L.GeoJSON | null = null;
const camadasContorno = new Map<string, L.Polygon>();
let overflowAnterior = "";
let camadas: L.CircleMarker[] = [];

const dadosPorMunicipio = computed(() =>
  agregarPorMunicipio(props.operacoes, encontrarChaveMunicipio),
);

const totalOperacoes = computed(() => props.operacoes.length);

const redimensionar = () => {
  if (!map) return;
  if (typeof requestAnimationFrame === "function") {
    requestAnimationFrame(() => map?.invalidateSize());
  } else {
    map.invalidateSize();
  }
};

const montarPopup = (municipio: string) => {
  const info = dadosPorMunicipio.value[municipio];
  const nomeSeguro = escaparHtml(municipio);

  if (!info) {
    return `<b>${nomeSeguro}</b><br><small>Nenhuma operação registrada</small>`;
  }

  const nomes = info.nomes
    .slice(0, 3)
    .map((nome) => escaparHtml(nome))
    .join(", ");

  return `<div style="min-width:190px">
      <b style="font-size:14px">${nomeSeguro}</b>
      <hr style="margin:5px 0">
      <b>Operações:</b> ${formatarNumero(info.count)}<br>
      <b>Efetivo total:</b> ${formatarNumero(info.efetivo)}
      ${nomes ? `<br><small>${nomes}</small>` : ""}
      <br>
      <button
        type="button"
        data-filtrar-municipio="${nomeSeguro}"
        style="margin-top:8px;width:100%;cursor:pointer;border:0;border-radius:6px;background:var(--color-pmro-blue);color:#fff;font-size:12px;font-weight:600;padding:6px 8px"
      >
        Filtrar este município
      </button>
    </div>`;
};

const chaveDoFeature = (
  feature: { properties?: { nome?: string } } | undefined,
) => {
  const nome = feature?.properties?.nome ?? "";
  return encontrarChaveMunicipio(nome) ?? nome;
};

const chaveFiltrada = computed(() =>
  props.municipioFiltrado
    ? encontrarChaveMunicipio(props.municipioFiltrado)
    : undefined,
);

const estaDestacado = (chave: string) =>
  Boolean(props.municipioFiltrado) &&
  (chave === chaveFiltrada.value ||
    normalizarTexto(chave) === normalizarTexto(props.municipioFiltrado));

const maxOperacoes = computed(() =>
  Math.max(
    0,
    ...Object.values(dadosPorMunicipio.value)
      .filter((info) => municipiosOficiais.has(info.chave))
      .map((info) => info.count),
  ),
);

const montarTooltip = (chave: string, count: number) => {
  const nome = escaparHtml(chave);
  const detalhe =
    count > 0
      ? `${formatarNumero(count)} ${count === 1 ? "operação" : "operações"}`
      : "Sem operações";
  return `<b>${nome}</b><br><small>${detalhe}</small>`;
};

const desenharContornos = () => {
  if (!map) return;

  if (camadaContornos) {
    map.removeLayer(camadaContornos);
    camadaContornos = null;
  }
  camadasContorno.clear();

  camadaContornos = L.geoJSON(malha, {
    pane: "municipios",
    style: (feature) => {
      const chave = chaveDoFeature(feature);
      const info = dadosPorMunicipio.value[chave];
      return estiloContorno(
        info?.count ?? 0,
        maxOperacoes.value,
        estaDestacado(chave),
      );
    },
    onEachFeature: (feature, layer) => {
      const chave = chaveDoFeature(feature);
      const info = dadosPorMunicipio.value[chave];
      const poligono = layer as L.Polygon;

      camadasContorno.set(chave, poligono);
      poligono.bindPopup(montarPopup(chave));
      poligono.bindTooltip(montarTooltip(chave, info?.count ?? 0), {
        sticky: true,
      });
      poligono.on("mouseover", () =>
        poligono.setStyle({ weight: estaDestacado(chave) ? 4 : 2.5 }),
      );
      poligono.on("mouseout", () => camadaContornos?.resetStyle(poligono));
    },
  }).addTo(map);
};

const desenharMarcadores = () => {
  if (!map) return;

  for (const camada of camadas) {
    map.removeLayer(camada);
  }
  camadas = [];

  const dados = dadosPorMunicipio.value;
  const filtrado = normalizarTexto(props.municipioFiltrado);
  const chaveFiltrada = props.municipioFiltrado
    ? encontrarChaveMunicipio(props.municipioFiltrado)
    : undefined;

  for (const [municipio, coords] of Object.entries(
    coordenadasMunicipiosRO,
  )) {
    const info = dados[municipio];
    const temDados = Boolean(info);
    const destaque =
      Boolean(filtrado) &&
      (normalizarTexto(municipio) === filtrado ||
        (chaveFiltrada !== undefined && chaveFiltrada === municipio));

    const raioBase = temDados ? calcularRaio(info!.count) : 5;
    const raio = destaque ? Math.max(raioBase, 9) : raioBase;

    const camada = L.circleMarker(coords, {
      radius: raio,
      fillColor: temDados ? "#1e3a5f" : "#9ca3af",
      color: destaque ? "var(--color-pmro-gold, #d4a017)" : "#ffffff",
      weight: destaque ? 3 : 2,
      opacity: 1,
      fillOpacity: temDados ? 0.85 : 0.4,
    })
      .addTo(map!)
      .bindPopup(montarPopup(municipio));

    camadas.push(camada);
  }
};

const criarMapa = () => {
  if (!mapContainer.value) return;
  if (map) {
    map.remove();
    map = null;
  }

  map = L.map(mapContainer.value, {
    zoomControl: true,
    attributionControl: true,
  }).setView([-11, -62.5], 7);

  map.createPane("municipios").style.zIndex = "350";

  camadaTiles = L.tileLayer(TILES, {
    attribution: ATRIBUICAO,
    maxZoom: 19,
  }).addTo(map);

  L.control.scale({ imperial: false, position: "bottomleft" }).addTo(map);

  camadaTiles.on("load", redimensionar);

  desenharMarcadores();
  desenharContornos();
};

const expandir = async () => {
  if (expandido.value) return;
  overflowAnterior = document.body.style.overflow;
  document.body.style.overflow = "hidden";
  expandido.value = true;
  await nextTick();
  redimensionar();
  botaoFechar.value?.focus();
};

const fechar = async () => {
  if (!expandido.value) return;
  expandido.value = false;
  document.body.style.overflow = overflowAnterior;
  overflowAnterior = "";
  await nextTick();
  redimensionar();
  botaoExpandir.value?.focus();
};

const recentrar = () => {
  map?.setView([-11, -62.5], 7);
};

const ajustar = () => {
  if (!map) return;

  const dados = dadosPorMunicipio.value;
  const pontos = Object.entries(coordenadasMunicipiosRO)
    .filter(([municipio]) => Boolean(dados[municipio]))
    .map(([, coords]) => coords);

  const alvo = pontos.length
    ? pontos
    : Object.values(coordenadasMunicipiosRO);

  const limites = L.latLngBounds(
    alvo.map(([lat, lng]) => L.latLng(lat, lng)),
  );
  map.fitBounds(limites, { padding: [28, 28] });
};

const aoClicarMapa = (evento: MouseEvent) => {
  const alvo = (evento.target as HTMLElement | null)?.closest?.(
    "[data-filtrar-municipio]",
  );
  if (!alvo) return;

  const municipio = alvo.getAttribute("data-filtrar-municipio");
  if (!municipio) return;

  emit("filtrar-municipio", municipio);
  map?.closePopup();
};

const aoTeclar = (evento: KeyboardEvent) => {
  if (evento.key === "Escape" && expandido.value) {
    void fechar();
  }
};

onMounted(() => {
  criarMapa();

  window.addEventListener("keydown", aoTeclar);
  window.addEventListener("resize", redimensionar);
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", aoTeclar);
  window.removeEventListener("resize", redimensionar);

  if (expandido.value || overflowAnterior) {
    document.body.style.overflow = overflowAnterior;
    overflowAnterior = "";
  }

  camadas = [];
  camadaTiles = null;
  map?.remove();
  map = null;
});

watch(
  () => props.operacoes,
  () => {
    desenharMarcadores();
    desenharContornos();
  },
  { deep: true },
);

watch(
  () => props.municipioFiltrado,
  () => {
    desenharMarcadores();
    desenharContornos();
  },
);
</script>

<template>
  <div
    ref="raiz"
    :role="expandido ? 'dialog' : undefined"
    :aria-modal="expandido ? 'true' : undefined"
    aria-label="Mapa de operações por município"
    :class="
      expandido
        ? 'fixed inset-0 z-[100] flex flex-col rounded-none bg-(--color-surface)'
        : 'card overflow-hidden'
    "
  >
    <div
      class="flex flex-wrap items-center justify-between gap-3 border-b border-(--color-border-subtle) px-4 py-3"
    >
      <div class="min-w-0">
        <h2 class="text-lg font-semibold text-(--color-text-primary)">
          Mapa de Operações por Município
        </h2>
        <p class="text-xs text-(--color-text-muted)">
          {{ totalOperacoes }}
          {{ totalOperacoes === 1 ? "operação no recorte" : "operações no recorte" }}
        </p>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          data-acao="recentrar"
          title="Recentrar em Rondônia"
          class="rounded-lg border border-(--color-border) px-3 py-1.5 text-xs font-medium text-(--color-text-secondary) transition-colors hover:border-(--color-pmro-blue) hover:text-(--color-pmro-blue)"
          @click="recentrar"
        >
          Recentrar
        </button>
        <button
          type="button"
          data-acao="ajustar"
          title="Ajustar aos municípios com operações"
          class="rounded-lg border border-(--color-border) px-3 py-1.5 text-xs font-medium text-(--color-text-secondary) transition-colors hover:border-(--color-pmro-blue) hover:text-(--color-pmro-blue)"
          @click="ajustar"
        >
          Ajustar
        </button>
        <button
          v-if="!expandido"
          ref="botaoExpandir"
          type="button"
          data-acao="expandir"
          title="Expandir mapa em tela cheia"
          class="rounded-lg bg-(--color-pmro-blue) px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
          @click="expandir"
        >
          Tela cheia
        </button>
        <button
          v-else
          ref="botaoFechar"
          type="button"
          data-acao="fechar"
          title="Fechar tela cheia (Esc)"
          class="rounded-lg bg-(--color-pmro-blue) px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
          @click="fechar"
        >
          Fechar
        </button>
      </div>
    </div>

    <div
      ref="mapContainer"
      class="w-full"
      :class="expandido ? 'min-h-0 flex-1' : 'rounded-b-lg'"
      :style="expandido ? undefined : { height: '520px' }"
      @click="aoClicarMapa"
    ></div>

    <div
      class="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-(--color-border-subtle) bg-(--color-surface) px-4 py-2.5 text-[11px] text-(--color-text-muted)"
    >
      <span class="inline-flex items-center gap-1.5">
        <span class="h-2.5 w-2.5 rounded-full bg-[#9ca3af]"></span>
        Sem operações
      </span>
      <span class="inline-flex items-center gap-1.5">
        <span class="h-3 w-3 rounded-full bg-[#1e3a5f]"></span>
        Com operações
      </span>
      <span class="inline-flex items-center gap-1.5">
        <span
          class="h-3 w-3 rounded-full border-2 border-(--color-pmro-gold) bg-transparent"
        ></span>
        Filtro ativo
      </span>
      <span class="ml-auto">Tamanho do círculo proporcional ao volume</span>
    </div>
  </div>
</template>

<style>
.leaflet-container {
  z-index: 0;
}

.leaflet-popup-content-wrapper {
  color: var(--color-text-primary);
  background: var(--color-surface);
}

.leaflet-popup-tip {
  background: var(--color-surface);
}

.leaflet-tooltip {
  color: var(--color-text-primary);
  background: var(--color-surface);
  border-color: var(--color-border);
}
</style>
