# Mapa de Operações com Contornos Municipais

## Objetivo

Melhorar o mapa do dashboard com a divisão territorial oficial dos municípios de
Rondônia e aparência clara em qualquer tema do aplicativo.

## Decisões

- **Mapa sempre claro**: usar somente os tiles do OpenStreetMap. Remover a
  alternância de tiles escuros (CARTO/Esri), o `MutationObserver` de tema e o
  fallback de erro. O tema do app continua afetando apenas a moldura, os popups
  e a legenda.
- **Malha oficial embutida**: usar a malha municipal do IBGE (52 municípios,
  qualidade mínima, ~62 KB) em `src/assets/municipios-ro.json`, sem chamadas de
  rede em runtime. Incluir atribuição "Malha municipal: IBGE" no mapa.
- **Polígonos como camada base**:
  - sem operações: preenchimento cinza-azulado bem claro;
  - com operações: azul PMRO com opacidade proporcional ao volume (10%–35%);
  - filtro ativo: contorno dourado mais espesso e preenchimento reforçado;
  - hover: tooltip com nome do município e quantidade de operações;
  - clique: popup com totais e botão "Filtrar este município", com HTML
    escapado.
- **Distritos preservados**: a planilha usa 126 localidades, das quais 74 não
  são sedes municipais (ex.: Izidolândia, Jaci-Paraná). Essas localidades
  continuam como círculos azuis, somente quando têm operações ou são o filtro
  ativo. Círculos de sedes municipais são substituídos pelo preenchimento do
  polígono.
- **Ajustar**: enquadrar os polígonos com operações e os círculos de distritos;
  sem operações, enquadrar toda a malha de Rondônia.
- **Legenda**: "Sem operações", "Com operações", "Filtro ativo" e "Intensidade
  proporcional ao volume".
- **Comportamento preservado**: tela cheia em overlay, fechamento com `Esc`,
  trava de scroll, recentrar, popups seguros e clique para filtrar.

## Fora de escopo

- Rótulos fixos com nomes de municípios sobre o mapa.
- Simplificação topológica além da qualidade mínima oferecida pelo IBGE.
- Alterar filtros, agregações ou KPIs do dashboard.
- Novas dependências.

## Riscos

- A malha tem 52 municípios e a planilha tem 126 localidades; os distritos são
  tratados como círculos para não perder dados.
- A qualidade mínima do IBGE simplifica as bordas, aceitável no zoom estadual.
- O bundle cresce ~62 KB (≈20 KB gzip).

## Validação

- Testes: malha desenhada, tiles sempre claros, destaque do filtro, distritos
  com círculos, popup escapado e tela cheia.
- `npx vitest run`, `npm run type-check`, `npm run build-only`.
