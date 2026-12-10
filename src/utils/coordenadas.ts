export const CHAVE_NAO_INFORMADO = "Não informado";

const aliasMunicipios: Record<string, string> = {
  "Alvorado d'Oeste": "Alvorada d'Oeste",
  "Ministro Andreaza": "Ministro Andreazza",
  "Nova-Mutum Paraná": "Nova Mutum-Paraná",
  "Governador Jorge Terixeira": "Governador Jorge Teixeira",
  "Candeias dos Jamari": "Candeias do Jamari",
  "Rolim de Moura do Guarporé": "Rolim de Moura do Guaporé",
  "Palmares": "Palmares D'Oeste",
  "Nova Mutum": "Nova Mutum-Paraná",
  "Mutum-Paraná": "Nova Mutum-Paraná",
};

const normalizar = (s: string) =>
  s.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\bd['\u2019]/g, 'do ')
    .replace(/[-]/g, ' ')
    .replace(/(.)\1+/g, '$1')
    .replace(/[^a-z0-9\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export interface LocalidadeEspecial {
  coords: [number, number];
  tipo: "localidade" | "nao-informado";
}

export const localidadesEspeciaisRO: Record<string, LocalidadeEspecial> = {
  Itinerante: { coords: [-9.8, -62.9], tipo: "localidade" },
  "Vale do Guaporé": { coords: [-12.1, -63.4], tipo: "localidade" },
  "Parna Mapinguari": { coords: [-9.15, -64.4], tipo: "localidade" },
  "Flona Bom Futuro": { coords: [-9.5, -63.5], tipo: "localidade" },
  "Fronteira Central (BR-429)": { coords: [-11.8, -63.1], tipo: "localidade" },
  [CHAVE_NAO_INFORMADO]: { coords: [-11.2, -62.7], tipo: "nao-informado" },
};

export const coordenadasMunicipiosRO: Record<string, [number, number]> = {
  "Porto Velho": [-8.760772, -63.899902],
  "Ji-Paraná": [-10.877741, -61.932152],
  "Ariquemes": [-9.905711, -63.032516],
  "Cacoal": [-11.434271, -61.456167],
  "Vilhena": [-12.750183, -60.148847],
  "Rolim de Moura": [-11.727071, -61.771411],
  "Jaru": [-10.431826, -62.478769],
  "Alvorada d'Oeste": [-11.346271, -62.28804],
  "Presidente Medici": [-11.168974, -61.898617],
  "Ouro Preto do Oeste": [-10.716717, -62.256532],
  "Buritis": [-10.194272, -63.832438],
  "Pimenta Bueno": [-11.671959, -61.197963],
  "Espigão d'Oeste": [-11.526574, -61.025187],
  "São Miguel do Guaporé": [-11.69372, -62.719222],
  "Guajará-Mirim": [-10.788927, -65.329566],
  "Nova Brasilândia d'Oeste": [-11.72468, -62.312665],
  "Candeias do Jamari": [-8.790696, -63.700502],
  "Itapuã do Oeste": [-9.196871, -63.180878],
  "Monte Negro": [-10.245823, -63.289988],
  "Mirante da Serra": [-11.028967, -62.669593],
  "Governador Jorge Teixeira": [-10.610031, -62.737071],
  "Teixeirópolis": [-10.905601, -62.241993],
  "Vale do Anari": [-9.862155, -62.187649],
  "Alto Alegre dos Parecis": [-12.131955, -61.834979],
  "Colorado do Oeste": [-13.117431, -60.545428],
  "Corumbiara": [-12.955111, -60.894732],
  "Chupinguaia": [-12.561115, -60.887694],
  "Cabixi": [-13.494479, -60.552032],
  "Cerejeiras": [-13.186987, -60.816836],
  "Parecis": [-12.175416, -61.603225],
  "São Felipe d'Oeste": [-11.902258, -61.502623],
  "Castanheiras": [-11.425304, -61.948228],
  "Primavera de Rondônia": [-11.829456, -61.315336],
  "Rio Crespo": [-9.699648, -62.901127],
  "Machadinho d'Oeste": [-9.443629, -61.981801],
  "Campo Novo de Rondônia": [-10.56731, -63.626551],
  "Alta Floresta d'Oeste": [-11.930794, -62.006809],
  "Alto Paraíso": [-9.714294, -63.318834],
  "Cacaulândia": [-10.348981, -62.904328],
  "Costa Marques": [-12.436715, -64.227971],
  "Cujubim": [-9.360655, -62.584579],
  "Ministro Andreazza": [-11.195961, -61.517437],
  "Nova Mamoré": [-10.407697, -65.334596],
  "Nova União": [-10.911517, -62.556368],
  "Novo Horizonte do Oeste": [-11.696145, -61.995137],
  "Pimenteiras do Oeste": [-13.482271, -61.047052],
  "Santa Luzia d'Oeste": [-11.907362, -61.777685],
  "Seringueiras": [-11.805454, -63.018234],
  "São Francisco do Guaporé": [-12.051977, -63.567968],
  "Theobroma": [-10.242129, -62.349836],
  "Urupá": [-11.126123, -62.363895],
  "Vale do Paraíso": [-10.446543, -62.135182],
  "Filadélfia d'Oeste": [-12.437181, -62.044004],
  "Izidolândia": [-12.601979, -62.176197],
  "Nova Gease d'Oeste": [-11.918211, -62.317227],
  "Rolim de Moura do Guaporé": [-13.081676, -62.276928],
  "Santo Antônio d'Oeste": [-12.087419, -62.104512],
  "Flor da Serra": [-12.457945, -61.91594],
  "Tancredópolis": [-11.187263, -62.174862],
  "Terra Boa": [-11.509843, -62.460474],
  "Bom Futuro": [-9.807644, -63.529838],
  "Joelândia": [-10.118039, -63.129952],
  "Riozinho": [-11.504096, -61.362321],
  "Divinópolis": [-11.308792, -61.186749],
  "Rio Branco": [-10.261706, -64.06063],
  "Três Coqueiros": [-10.444439, -63.969273],
  "Triunfo": [-9.279692, -63.466905],
  "Jardinópolis": [-11.496268, -61.888759],
  "Boa Esperança": [-12.29573, -61.047609],
  "Novo Plano": [-12.447997, -61.104517],
  "Alto Guarajus": [-12.974695, -61.044984],
  "Príncipe da Beira": [-12.426715, -64.422408],
  "São Domingos do Guaporé": [-12.075653, -64.027495],
  "Boa Vista do Pacarana": [-11.00529, -60.846925],
  "Nova Esperança": [-11.503194, -61.129757],
  "Novo Paraíso": [-11.461962, -60.92205],
  "Colina Verde": [-10.541046, -63.017596],
  "Iata": [-10.585872, -65.378153],
  "Surpresa": [-11.884292, -65.016247],
  "Bom Jesus": [-10.314267, -62.241514],
  "Santa Cruz da Serra": [-10.651535, -62.586801],
  "Tarilândia": [-10.8552, -62.797436],
  "Nova Colina": [-10.791654, -61.69195],
  "Nova Londrina": [-11.064696, -62.010034],
  "Oriente Novo": [-9.588351, -62.394557],
  "Quinto BEC": [-9.684439, -62.209319],
  "Tabajara": [-8.937608, -62.057609],
  "Araras": [-10.05396, -65.322208],
  "Jacynópolis": [-10.269538, -64.286772],
  "Nova Dimensão": [-10.365629, -64.806115],
  "Palmeiras": [-10.379699, -64.972599],
  "Migrantinópolis": [-11.725802, -62.14495],
  "Rondominas": [-10.512414, -61.99998],
  "Marco Rondon": [-12.0121, -60.0868],
  "Abunã": [-9.700367, -65.36811],
  "Calama": [-8.026772, -62.875364],
  "Demarcação": [-8.171956, -62.780602],
  "Extrema": [-9.771239, -66.359563],
  "Fortaleza do Abunã": [-9.78474, -65.527145],
  "Jaci-Paraná": [-9.257552, -64.414282],
  "Nova Mutum-Paraná": [-9.28596, -64.547799],
  "Nazaré": [-8.16598, -63.320104],
  "Nova Califórnia": [-9.753569, -66.612658],
  "São Carlos": [-8.437619, -63.499004],
  "Vista Alegre do Abunã": [-9.658353, -65.736303],
  "Rio Pardo": [-9.63059, -63.966464],
  "União Bandeirantes": [-9.703414, -64.528253],
  "Estrela de Rondônia": [-11.302884, -61.783353],
  "Novo Riachuelo": [-11.082931, -61.658908],
  "Vila Bandeira Branca": [-11.078328, -61.918739],
  "Vila Camargo": [-11.128988, -61.974186],
  "Nova Estrela de Rondônia": [-11.726598, -61.549065],
  "Santana do Guaporé": [-11.725785, -62.49635],
  "Nova Conquista": [-12.98296, -60.285867],
  "Marco Azul": [-9.792609, -63.777803],
  "Estrela Azul": [-9.221398, -62.041459],
  "Nova Samuel": [-8.657377, -63.413018],
  "14 de abril": [-11.406596, -60.752343],
  "Roosevelt": [-11.357188, -60.671035],
  "Porto Murtinho": [-12.29296, -63.396981],
  "Pedras Negras": [-12.851015, -62.902258],
  "Da Penha": [-9.859792, -65.265668],
  "Palmares D'Oeste": [-10.028077, -62.348202],
  "Estrela D'Oeste": [-13.407329, -60.693482],
  "Planalto São Luiz": [-13.374422, -60.415552],
  "Rolim de Moura do Guaporé (Porto Rolim)": [-13.080952, -62.276463],
};

const chavesConhecidas = [
  ...Object.keys(coordenadasMunicipiosRO),
  ...Object.keys(localidadesEspeciaisRO),
];

const chavesExatas = new Set(chavesConhecidas);
const chavePorNormalizado = new Map(
  chavesConhecidas.map((chave) => [normalizar(chave), chave]),
);
const aliasPorNormalizado = new Map(
  Object.entries(aliasMunicipios).map(([apelido, alvo]) => [
    normalizar(apelido),
    alvo,
  ]),
);

export function encontrarChaveMunicipio(nome: string): string | undefined {
  const original = String(nome ?? "").trim();
  if (!original) return undefined;
  if (chavesExatas.has(original)) return original;

  const normalizado = normalizar(original);
  const direto = chavePorNormalizado.get(normalizado);
  if (direto) return direto;

  const alias = aliasPorNormalizado.get(normalizado);
  if (alias) return alias;

  const semParenteses = original.replace(/\s*\([^)]*\)\s*/g, " ").trim();
  if (semParenteses !== original) {
    const normalizadoSemParenteses = normalizar(semParenteses);
    return (
      chavePorNormalizado.get(normalizadoSemParenteses) ??
      aliasPorNormalizado.get(normalizadoSemParenteses)
    );
  }

  return undefined;
}
