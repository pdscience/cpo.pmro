import { mkdir, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const URL_MALHA =
  "https://servicodados.ibge.gov.br/api/v3/malhas/estados/11?formato=application/vnd.geo+json&qualidade=minima&intrarregiao=municipio";
const URL_NOMES =
  "https://servicodados.ibge.gov.br/api/v1/localidades/estados/11/municipios";

const baixar = async (url) => {
  const resposta = await fetch(url);
  if (!resposta.ok) throw new Error(`${url}: HTTP ${resposta.status}`);
  return resposta.json();
};

const [malha, municipios] = await Promise.all([
  baixar(URL_MALHA),
  baixar(URL_NOMES),
]);

const nomePorCodigo = new Map(
  municipios.map((municipio) => [String(municipio.id), municipio.nome]),
);

const features = malha.features.map((feature) => {
  const codigo = String(feature.properties.codarea);
  return {
    type: "Feature",
    properties: {
      codigo,
      nome: nomePorCodigo.get(codigo) ?? codigo,
    },
    geometry: feature.geometry,
  };
});

const destino = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../src/assets/municipios-ro.json",
);
await mkdir(dirname(destino), { recursive: true });
await writeFile(
  destino,
  `${JSON.stringify({ type: "FeatureCollection", features })}\n`,
);
console.log(`Malha de RO gerada: ${features.length} municípios`);
