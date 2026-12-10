<script setup lang="ts">
import { ref, computed } from "vue";
import { useOperacaoStore } from "@/stores/operacao";
import { jsPDF } from "jspdf";
import { applyPlugin } from "jspdf-autotable";

// Registra o plugin autoTable no construtor jsPDF para que doc.autoTable esteja disponível.
applyPlugin(jsPDF);

const store = useOperacaoStore();

const ANO_RELATORIO = "2026";
const anoCorrente = new Date().getFullYear().toString();
const periodoInicio = ref("");
const periodoFim = ref("");
const organizacaoSelecionada = ref("");
const filtroCRP = ref("");
const filtroPoliciamento = ref("");
const filtroTipoRecurso = ref("");
const filtroArea = ref("");
const filtroMunicipio = ref("");
const filtroOrgao = ref("");
const buscaTexto = ref("");

const dataMinimaLancamento = computed(() => {
  if (!store.operacoesReais.length) return "";
  const datas = store.operacoesReais
    .map((op) => op.diaInicio)
    .filter(Boolean)
    .sort();
  return datas[0] || "";
});

// Unique values for filter dropdowns
const crpsUnicos = computed(() => [
  ...new Set(
    store.operacoesReais.map((o) => (o.comandoRegional || o.crp)?.trim()).filter(Boolean),
  ),
]);
const organizacoesUnicas = computed(() => [
  ...new Set(store.operacoesReais.map((o) => o.organizacaoPolicialMilitar).filter(Boolean)),
]);
const policiamentosUnicos = computed(() => [
  ...new Set(store.operacoesReais.map((o) => o.empregoPoliciciamento).filter(Boolean)),
]);
const tiposRecursoUnicos = computed(() => [
  ...new Set(store.operacoesReais.map((o) => o.tipoRecurso).filter(Boolean)),
]);
const areasUnicas = computed(() => [...new Set(store.operacoesReais.map((o) => o.area).filter(Boolean))]);
const municipiosUnicos = computed(() =>
  [...new Set(store.operacoesReais.map((o) => o.municipio).filter(Boolean))].sort(),
);
const orgaosUnicos = computed(() =>
  [...new Set(store.operacoesReais.map((o) => o.orgaoDemandante).filter(Boolean))].sort(),
);

const operacoesFiltradas = computed(() => {
  return store.operacoesReais.filter((op) => {
    const matchesOrg =
      !organizacaoSelecionada.value ||
      (op.organizacaoPolicialMilitar &&
        op.organizacaoPolicialMilitar
          .toLowerCase()
          .includes(organizacaoSelecionada.value.toLowerCase()));
    const matchesInicio = !periodoInicio.value || op.diaInicio >= periodoInicio.value;
    const matchesFim = !periodoFim.value || op.diaInicio <= periodoFim.value;
    const matchesCRP =
      !filtroCRP.value ||
      (op.comandoRegional && op.comandoRegional.toLowerCase().trim() === filtroCRP.value.toLowerCase().trim()) ||
      (op.crp && op.crp.toLowerCase().trim() === filtroCRP.value.toLowerCase().trim());
    const matchesPol =
      !filtroPoliciamento.value || op.empregoPoliciciamento === filtroPoliciamento.value;
    const matchesTipo = !filtroTipoRecurso.value || op.tipoRecurso === filtroTipoRecurso.value;
    const matchesArea = !filtroArea.value || op.area === filtroArea.value;
    const matchesMun = !filtroMunicipio.value || op.municipio === filtroMunicipio.value;
    const matchesOrgao = !filtroOrgao.value || op.orgaoDemandante === filtroOrgao.value;
    const matchesBusca =
      !buscaTexto.value ||
      (op.nomeOperacaoApoio &&
        op.nomeOperacaoApoio.toLowerCase().includes(buscaTexto.value.toLowerCase())) ||
      (op.numeroSei && op.numeroSei.toLowerCase().includes(buscaTexto.value.toLowerCase())) ||
      (op.codOperacaoSiseg &&
        op.codOperacaoSiseg.toLowerCase().includes(buscaTexto.value.toLowerCase()));
    return (
      matchesOrg &&
      matchesInicio &&
      matchesFim &&
      matchesCRP &&
      matchesPol &&
      matchesTipo &&
      matchesArea &&
      matchesMun &&
      matchesOrgao &&
      matchesBusca
    );
  });
});

// KPIs
const totalRecurso = computed(() =>
  operacoesFiltradas.value.reduce((s, o) => s + (o.recursoFinanceiroEmpregado || 0), 0),
);
const totalGasto = computed(() =>
  operacoesFiltradas.value.reduce((s, o) => s + (o.valorGasto || 0), 0),
);
const totalEfetivo = computed(() =>
  operacoesFiltradas.value.reduce((s, o) => s + (o.qtdeEfetivo || 0), 0),
);
const totalViaturas = computed(() =>
  operacoesFiltradas.value.reduce((s, o) => s + (o.qtdeViaturas || 0), 0),
);
const totalDias = computed(() => operacoesFiltradas.value.reduce((s, o) => s + (o.totalDias || 0), 0));
const totalOperacoes = computed(() => operacoesFiltradas.value.length);
const totalMunicipios = computed(
  () => new Set(operacoesFiltradas.value.map((o) => o.municipio).filter(Boolean)).size,
);
const totalOrgaos = computed(
  () => new Set(operacoesFiltradas.value.map((o) => o.orgaoDemandante).filter(Boolean)).size,
);

const custoPorDia = computed(() =>
  totalDias.value > 0 ? totalRecurso.value / totalDias.value : 0,
);
const custoPorEfetivo = computed(() =>
  totalEfetivo.value > 0 ? totalRecurso.value / totalEfetivo.value : 0,
);
const taxaExecucao = computed(() =>
  totalRecurso.value > 0 ? (totalGasto.value / totalRecurso.value) * 100 : 0,
);

// Agrupamentos
const porMunicipio = computed(() => {
  const g: Record<
    string,
    { count: number; recurso: number; gasto: number; efetivo: number; viaturas: number }
  > = {};
  operacoesFiltradas.value.forEach((op) => {
    const k = op.municipio || "Não informado";
    if (!g[k]) g[k] = { count: 0, recurso: 0, gasto: 0, efetivo: 0, viaturas: 0 };
    g[k].count++;
    g[k].recurso += op.recursoFinanceiroEmpregado || 0;
    g[k].gasto += op.valorGasto || 0;
    g[k].efetivo += op.qtdeEfetivo || 0;
    g[k].viaturas += op.qtdeViaturas || 0;
  });
  return Object.entries(g)
    .map(([municipio, d]) => ({ municipio, ...d }))
    .sort((a, b) => b.recurso - a.recurso);
});

const porTipo = computed(() => {
  const g: Record<string, { count: number; recurso: number; efetivo: number }> = {};
  operacoesFiltradas.value.forEach((op) => {
    const k = op.empregoPoliciciamento || "Não informado";
    if (!g[k]) g[k] = { count: 0, recurso: 0, efetivo: 0 };
    g[k].count++;
    g[k].recurso += op.recursoFinanceiroEmpregado || 0;
    g[k].efetivo += op.qtdeEfetivo || 0;
  });
  return Object.entries(g)
    .map(([tipo, d]) => ({ tipo, ...d }))
    .sort((a, b) => b.recurso - a.recurso);
});

const porTipoPorCRP = computed(() => {
  const g: Record<string, { count: number; recurso: number; efetivo: number; crp: string }> = {};
  operacoesFiltradas.value.forEach((op) => {
    const crp = op.comandoRegional || op.crp || "Não informado";
    if (!g[crp]) g[crp] = { count: 0, recurso: 0, efetivo: 0, crp };
    g[crp].count++;
    g[crp].recurso += op.recursoFinanceiroEmpregado || 0;
    g[crp].efetivo += op.qtdeEfetivo || 0;
  });
  return Object.entries(g)
    .map(([key, d]) => ({ crp: key, count: d.count, recurso: d.recurso, efetivo: d.efetivo }))
    .sort((a, b) => b.recurso - a.recurso);
});

const porOrganizacao = computed(() => {
  const g: Record<string, { count: number; recurso: number; efetivo: number }> = {};
  operacoesFiltradas.value.forEach((op) => {
    const k = op.organizacaoPolicialMilitar || "Não informado";
    if (!g[k]) g[k] = { count: 0, recurso: 0, efetivo: 0 };
    g[k].count++;
    g[k].recurso += op.recursoFinanceiroEmpregado || 0;
    g[k].efetivo += op.qtdeEfetivo || 0;
  });
  return Object.entries(g)
    .map(([org, d]) => ({ org, ...d }))
    .sort((a, b) => b.count - a.count);
});

const porArea = computed(() => {
  const g: Record<string, { count: number; recurso: number }> = {};
  operacoesFiltradas.value.forEach((op) => {
    const k = op.area || "Não informado";
    if (!g[k]) g[k] = { count: 0, recurso: 0 };
    g[k].count++;
    g[k].recurso += op.recursoFinanceiroEmpregado || 0;
  });
  return Object.entries(g)
    .map(([area, d]) => ({ area, ...d }))
    .sort((a, b) => b.count - a.count);
});

const parseData = (dataStr: string | undefined | null): Date | null => {
  if (!dataStr || typeof dataStr !== "string") return null;
  const trimmed = dataStr.trim();
  if (!trimmed) return null;

  if (trimmed.includes("/")) {
    const parts = trimmed.split("/");
    if (parts.length === 3) {
      const [day, month, year] = parts.map(Number);
      if (day && month && year) {
        return new Date(year, month - 1, day);
      }
    }
  }

  const d = new Date(trimmed);
  return isNaN(d.getTime()) ? null : d;
};

const porMes = computed(() => {
  const mesesNomes: string[] = [
    "Jan",
    "Fev",
    "Mar",
    "Abr",
    "Mai",
    "Jun",
    "Jul",
    "Ago",
    "Set",
    "Out",
    "Nov",
    "Dez",
  ];
  const g: Record<string, number> = {};
  operacoesFiltradas.value
    .filter((op) => op.diaInicio && op.diaInicio.startsWith(ANO_RELATORIO))
    .forEach((op) => {
      const dia = op.diaInicio;
      if (!dia) return;
      const parts = dia.split(/[\/\-]/);
      let month = 0;
      if (parts.length === 3 && parts[0] && parts[1]) {
        if (parts[0].length === 4) {
          month = parseInt(parts[1], 10);
        } else {
          month = parseInt(parts[0], 10);
        }
      }
      if (!month) return;
      const m = mesesNomes[month - 1];
      if (!m) return;
      g[m] = (g[m] || 0) + 1;
    });
  return mesesNomes.map((m) => ({ mes: m, total: g[m] || 0 }));
});
const maxPorMes = computed(() => Math.max(...porMes.value.map((m) => m.total), 1));
const maxPorOrg = computed(() => Math.max(...porOrganizacao.value.map((o) => o.count), 1));

const formatCurrency = (v: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(v);
const formatDate = (d: string) => new Date(d).toLocaleDateString("pt-BR");
const pct = (v: number, t: number) => (t > 0 ? Math.min((v / t) * 100, 100) : 0);

const temFiltroAtivo = computed(
  () =>
    !!buscaTexto.value ||
    !!periodoInicio.value ||
    !!periodoFim.value ||
    !!organizacaoSelecionada.value ||
    !!filtroCRP.value ||
    !!filtroPoliciamento.value ||
    !!filtroTipoRecurso.value ||
    !!filtroArea.value ||
    !!filtroMunicipio.value ||
    !!filtroOrgao.value,
);

const chipsFiltrosAtivos = computed(() => {
  const chips: Array<[string, string]> = [];
  if (buscaTexto.value) chips.push(["busca", buscaTexto.value]);
  if (periodoInicio.value) chips.push(["início", new Date(periodoInicio.value).toLocaleDateString("pt-BR")]);
  if (periodoFim.value) chips.push(["fim", new Date(periodoFim.value).toLocaleDateString("pt-BR")]);
  if (organizacaoSelecionada.value) chips.push(["bpm", organizacaoSelecionada.value]);
  if (filtroCRP.value) chips.push(["crp", filtroCRP.value]);
  if (filtroPoliciamento.value) chips.push(["policiamento", filtroPoliciamento.value]);
  if (filtroTipoRecurso.value) chips.push(["tipoRecurso", filtroTipoRecurso.value]);
  if (filtroArea.value) chips.push(["area", filtroArea.value]);
  if (filtroMunicipio.value) chips.push(["municipio", filtroMunicipio.value]);
  if (filtroOrgao.value) chips.push(["orgao", filtroOrgao.value]);
  return chips;
});

const removerChipFiltro = (campo: string) => {
  switch (campo) {
    case "busca": buscaTexto.value = ""; break;
    case "início": periodoInicio.value = ""; break;
    case "fim": periodoFim.value = ""; break;
    case "bpm": organizacaoSelecionada.value = ""; break;
    case "crp": filtroCRP.value = ""; break;
    case "policiamento": filtroPoliciamento.value = ""; break;
    case "tipoRecurso": filtroTipoRecurso.value = ""; break;
    case "area": filtroArea.value = ""; break;
    case "municipio": filtroMunicipio.value = ""; break;
    case "orgao": filtroOrgao.value = ""; break;
  }
};

// ---------- PDF ----------
const gerarPDF = () => {
  const dados = operacoesFiltradas.value;
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  // ---------- Cabeçalho ----------
  doc.setFillColor(30, 58, 95); // #1e3a5f
  doc.rect(0, 0, pageWidth, 40, "F");
  doc.setFillColor(212, 160, 23); // #d4a017
  doc.rect(0, 40, pageWidth, 4, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont("helvetica", "bold");
  doc.text("RELATÓRIO DE OPERAÇÕES POLICIAIS", margin, 22);

  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(200, 210, 220);
  doc.text("Polícia Militar do Estado de Rondônia — Centro de Planejamento Operacional", margin, 32);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.setFont("helvetica", "bold");
  doc.text("Gerado em:", margin, 38);
  doc.setFont("helvetica", "normal");
  doc.text(new Date().toLocaleString("pt-BR"), margin + 25, 38);
  doc.text(
    `Período: ${periodoInicio.value ? new Date(periodoInicio.value).toLocaleDateString("pt-BR") : "início"} até ${periodoFim.value ? new Date(periodoFim.value).toLocaleDateString("pt-BR") : "hoje"}`,
    margin,
    44,
  );

  let y = 52;

  // ---------- Resumo Executivo ----------
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 58, 95);
  doc.text("RESUMO EXECUTIVO", margin, y);
  y += 7;

  const kpiRows = [
    ["Total de Operações", totalOperacoes.value.toLocaleString("pt-BR")],
    ["Efetivo Empregado", totalEfetivo.value.toLocaleString("pt-BR")],
    ["Viaturas", totalViaturas.value.toLocaleString("pt-BR")],
    ["Dias de Operação", totalDias.value.toLocaleString("pt-BR")],
    ["Recurso Empregado", formatCurrency(totalRecurso.value)],
    ["Valor Gasto", formatCurrency(totalGasto.value)],
    ["Custo Médio por Dia", formatCurrency(custoPorDia.value)],
    ["Custo Médio por Policial", formatCurrency(custoPorEfetivo.value)],
    ["Taxa de Execução", taxaExecucao.value.toFixed(1) + "%"],
    ["Municípios/Distritos", totalMunicipios.value.toString()],
    ["Órgãos Demandantes", totalOrgaos.value.toString()],
  ];

  (doc as any).autoTable({
    startY: y,
    head: [["Indicador", "Valor"]],
    body: kpiRows,
    theme: "striped",
    headStyles: { fillColor: [30, 58, 95], textColor: [255, 255, 255], fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: [40, 40, 40] },
    columnStyles: { 0: { cellWidth: 100, fontStyle: "bold" }, 1: { cellWidth: 70, halign: "right" } },
    margin: { left: margin, right: margin },
    tableWidth: "wrap",
    styles: { overflow: "linebreak" },
  });
  y = (doc as any).lastAutoTable.finalY + 10;

  // ---------- Filtros Aplicados ----------
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 58, 95);
  doc.text("FILTROS APLICADOS", margin, y);
  y += 7;

  const filtros: Array<[string, string]> = [];
  if (buscaTexto.value) filtros.push(["Busca", buscaTexto.value]);
  if (periodoInicio.value)
    filtros.push(["Período Início", new Date(periodoInicio.value).toLocaleDateString("pt-BR")]);
  if (periodoFim.value)
    filtros.push(["Período Fim", new Date(periodoFim.value).toLocaleDateString("pt-BR")]);
  if (organizacaoSelecionada.value) filtros.push(["BPM/Organização", organizacaoSelecionada.value]);
  if (filtroCRP.value) filtros.push(["CRP", filtroCRP.value]);
  if (filtroPoliciamento.value) filtros.push(["Policiamento", filtroPoliciamento.value]);
  if (filtroTipoRecurso.value) filtros.push(["Tipo de Recurso", filtroTipoRecurso.value]);
  if (filtroArea.value) filtros.push(["Área", filtroArea.value]);
  if (filtroMunicipio.value) filtros.push(["Município/Distrito", filtroMunicipio.value]);
  if (filtroOrgao.value) filtros.push(["Órgão Demandante", filtroOrgao.value]);

  if (filtros.length > 0) {
    (doc as any).autoTable({
      startY: y,
      head: [["Filtro", "Valor"]],
      body: filtros,
      theme: "striped",
      headStyles: { fillColor: [30, 58, 95], textColor: [255, 255, 255], fontSize: 9 },
      bodyStyles: { fontSize: 9 },
      columnStyles: { 0: { cellWidth: 80, fontStyle: "bold" }, 1: { cellWidth: 100 } },
      margin: { left: margin, right: margin },
      tableWidth: "wrap",
      styles: { overflow: "linebreak" },
    });
    y = (doc as any).lastAutoTable.finalY + 10;
  } else {
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(120, 120, 120);
    doc.text("Nenhum filtro aplicado", margin, y);
    y += 8;
  }

  // ---------- Por Município ----------
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 58, 95);
  doc.text("OPERAÇÕES POR MUNICÍPIO / DISTRITO", margin, y);
  y += 7;

  if (porMunicipio.value.length > 0) {
    (doc as any).autoTable({
      startY: y,
      head: [["Município / Distrito", "Operações", "Efetivo", "Viaturas", "Recurso Empregado"]],
      body: porMunicipio.value.map((item) => [
        item.municipio,
        item.count.toString(),
        item.efetivo.toString(),
        item.viaturas.toString(),
        formatCurrency(item.recurso),
      ]),
      theme: "striped",
      headStyles: { fillColor: [30, 58, 95], textColor: [255, 255, 255], fontSize: 8 },
      bodyStyles: { fontSize: 8 },
      columnStyles: {
        0: { cellWidth: 70 },
        1: { cellWidth: 20, halign: "center" },
        2: { cellWidth: 30, halign: "right" },
        3: { cellWidth: 25, halign: "right" },
        4: { cellWidth: 45, halign: "right" },
      },
      margin: { left: margin, right: margin },
      tableWidth: "wrap",
      styles: { overflow: "linebreak" },
    });
    y = (doc as any).lastAutoTable.finalY + 10;
  } else {
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text("Nenhum dado encontrado", margin, y);
    y += 8;
  }

  // ---------- Por BPM / Organização ----------
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 58, 95);
  doc.text("OPERAÇÕES POR BPM / ORGANIZAÇÃO", margin, y);
  y += 7;

  if (porOrganizacao.value.length > 0) {
    (doc as any).autoTable({
      startY: y,
      head: [["BPM / Organização", "Operações", "Recurso Empregado", "Efetivo"]],
      body: porOrganizacao.value.map((item) => [
        item.org,
        item.count.toString(),
        formatCurrency(item.recurso),
        item.efetivo.toString(),
      ]),
      theme: "striped",
      headStyles: { fillColor: [30, 58, 95], textColor: [255, 255, 255], fontSize: 7 },
      bodyStyles: { fontSize: 8 },
      columnStyles: {
        0: { cellWidth: 70 },
        1: { cellWidth: 20, halign: "center" },
        2: { cellWidth: 55, halign: "right" },
        3: { cellWidth: 25, halign: "center" },
      },
      margin: { left: margin, right: margin },
      tableWidth: "wrap",
      styles: { overflow: "linebreak" },
    });
    y = (doc as any).lastAutoTable.finalY + 10;
  }

  // ---------- Por CRP ----------
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 58, 95);
  doc.text("OPERAÇÕES POR CRP", margin, y);
  y += 7;

  if (porTipoPorCRP.value.length > 0) {
    (doc as any).autoTable({
      startY: y,
      head: [["CRP", "Operações", "Recurso Empregado", "Efetivo"]],
      body: porTipoPorCRP.value.map((item) => [
        item.crp,
        item.count.toString(),
        formatCurrency(item.recurso),
        item.efetivo.toString(),
      ]),
      theme: "striped",
      headStyles: { fillColor: [30, 58, 95], textColor: [255, 255, 255], fontSize: 7 },
      bodyStyles: { fontSize: 8 },
      columnStyles: {
        0: { cellWidth: 30 },
        1: { cellWidth: 20, halign: "center" },
        2: { cellWidth: 55, halign: "right" },
        3: { cellWidth: 30, halign: "center" },
      },
      margin: { left: margin, right: margin },
      tableWidth: "wrap",
      styles: { overflow: "linebreak" },
    });
    y = (doc as any).lastAutoTable.finalY + 10;
  }

  // ---------- Detalhamento ----------
  doc.addPage();
  y = margin;
  doc.setFontSize(13);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 58, 95);
  doc.text("DETALHAMENTO DAS OPERAÇÕES", margin, y);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(120, 120, 120);
  doc.text(`${dados.length} registro(s)`, margin + 150, y);
  y += 8;

  if (dados.length > 0) {
    (doc as any).autoTable({
      startY: y,
      head: [
        ["Operação", "Município", "Data Início", "Dias", "Efetivo", "Viaturas", "Recurso", "BPM", "CRP"],
      ],
      body: dados.map((op) => [
        op.nomeOperacaoApoio || "-",
        op.municipio || "-",
        op.diaInicio ? formatDate(op.diaInicio) : "-",
        op.totalDias?.toString() || "-",
        op.qtdeEfetivo?.toString() || "-",
        op.qtdeViaturas?.toString() || "-",
        formatCurrency(op.recursoFinanceiroEmpregado || 0),
        op.organizacaoPolicialMilitar || "-",
        op.comandoRegional || op.crp || "-",
      ]),
      theme: "striped",
      headStyles: { fillColor: [30, 58, 95], textColor: [255, 255, 255], fontSize: 7 },
      bodyStyles: { fontSize: 7 },
      columnStyles: {
        0: { cellWidth: 28 },
        1: { cellWidth: 22 },
        2: { cellWidth: 18 },
        3: { cellWidth: 12, halign: "center" },
        4: { cellWidth: 15, halign: "center" },
        5: { cellWidth: 15, halign: "center" },
        6: { cellWidth: 32, halign: "right" },
        7: { cellWidth: 24 },
        8: { cellWidth: 14 },
      },
      margin: { left: margin, right: margin },
      tableWidth: 180,
      styles: { overflow: "linebreak" },
    });
  } else {
    doc.setFontSize(9);
    doc.setTextColor(120, 120, 120);
    doc.text("Nenhuma operação encontrada com os filtros selecionados.", margin, y + 10);
  }

  // Rodapé
  const totalPages = doc.internal.pages.length;
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(7);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(120, 120, 120);
    doc.text(
      `Página ${i} de ${totalPages} — Relatório de Operações Policiais — PMRO`,
      pageWidth - margin - 60,
      pageHeight - 8,
      { align: "right" },
    );
  }

  const nomeArquivo = `relatorio_operacoes_${new Date().toISOString().split("T")[0]}.pdf`;
  doc.save(nomeArquivo);
};

const gerarCSV = () => {
  const headers = [
    "Data Início",
    "Total Dias",
    "Organização Policial",
    "Município",
    "Emprego",
    "Nome Operação",
    "Área",
    "Órgão Demandante",
    "Nº SEI",
    "Qtde Efetivo",
    "Qtde Viaturas",
    "Recurso Financeiro",
    "Valor Gasto",
    "Código SISEG",
    "CRP",
    "Status",
  ];
  const rows = operacoesFiltradas.value.map((op) => [
    op.diaInicio,
    op.totalDias,
    op.organizacaoPolicialMilitar,
    op.municipio,
    op.empregoPoliciciamento,
    op.nomeOperacaoApoio,
    op.area,
    op.orgaoDemandante,
    op.numeroSei,
    op.qtdeEfetivo,
    op.qtdeViaturas,
    op.recursoFinanceiroEmpregado,
    op.valorGasto,
    op.codOperacaoSiseg,
    op.comandoRegional || op.crp,
    op.status,
  ]);
  const csv = [headers, ...rows].map((r) => r.join(";")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `relatorio_operacoes_${new Date().toISOString().split("T")[0]}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};
</script>

<template>
  <div class="space-y-6 print:space-y-4">
    <!-- Header -->
    <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-4 print:hidden">
      <div>
        <h1 class="text-2xl font-bold text-(--color-text-primary) tracking-tight">
          Relatórios
        </h1>
        <p class="text-(--color-text-muted)">
          Relatórios gerenciais e operacionais
        </p>
      </div>
      <div class="flex items-center gap-2">
        <button
          @click="gerarPDF"
          class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-(--color-pmro) hover:bg-(--color-pmro)/90 text-white text-sm font-semibold transition-colors shadow-sm"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z"
            />
          </svg>
          Baixar PDF
        </button>
        <button
          @click="gerarCSV"
          class="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-(--color-border) text-(--color-text-secondary) text-sm font-medium hover:bg-(--color-surface-elevated) transition-colors"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
            />
          </svg>
          Exportar CSV
        </button>
      </div>
    </div>

    <!-- Print header -->
    <div class="hidden print:block mb-6">
      <div class="flex items-center justify-between border-b-2 border-(--color-pmro) pb-3 mb-4">
        <div>
          <h1 class="text-2xl font-bold text-(--color-pmro)">Relatório de Operações Policiais</h1>
          <p class="text-sm text-(--color-text-muted) mt-0.5">Polícia Militar do Estado de Rondônia — CPO</p>
        </div>
        <div class="text-right text-xs text-(--color-text-muted)">
          <p>Gerado em {{ new Date().toLocaleString("pt-BR") }}</p>
          <p v-if="periodoInicio || periodoFim">
            Período:
            {{ periodoInicio ? new Date(periodoInicio).toLocaleDateString("pt-BR") : "início" }} até
            {{ periodoFim ? new Date(periodoFim).toLocaleDateString("pt-BR") : "hoje" }}
          </p>
          <p v-if="organizacaoSelecionada">Organização: {{ organizacaoSelecionada }}</p>
        </div>
      </div>
    </div>

    <!-- Filters -->
    <div class="card p-5 rounded-xl border border-(--color-border-subtle) bg-(--color-surface) print:hidden">
      <div class="flex items-center justify-between mb-4">
        <div class="flex items-center gap-2">
          <svg class="w-4 h-4 text-(--color-text-muted)" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <h3 class="text-sm font-semibold text-(--color-text-primary)">Filtros</h3>
        </div>
        <button
          @click="
            periodoInicio = anoCorrente + '-01-01';
            periodoFim = '';
            organizacaoSelecionada = '';
            filtroCRP = '';
            filtroPoliciamento = '';
            filtroTipoRecurso = '';
            filtroArea = '';
            filtroMunicipio = '';
            filtroOrgao = '';
            buscaTexto = '';
          "
          :disabled="!temFiltroAtivo"
          class="text-xs font-medium text-(--color-pmro) hover:text-(--color-pmro) hover:underline disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          Limpar tudo
        </button>
      </div>

      <div v-if="temFiltroAtivo" class="flex flex-wrap gap-2 mb-4">
        <span
          v-for="[campo, valor] in chipsFiltrosAtivos"
          :key="campo"
          class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-(--color-pmro)/10 text-(--color-pmro) text-xs font-medium border border-(--color-pmro)/20"
        >
          <span>{{ valor }}</span>
          <button
            @click="removerChipFiltro(campo)"
            class="ml-1 hover:bg-(--color-pmro) hover:text-white transition-colors"
          >
            <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </span>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
        <div class="sm:col-span-2">
          <label class="block text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
            Buscar
          </label>
          <div class="relative">
            <input
              v-model="buscaTexto"
              type="text"
              placeholder="Nome, SEI ou Código SISEG..."
              class="w-full border border-(--color-border) rounded-lg px-3 py-2 text-sm pl-9 focus:outline-none focus:ring-1 focus:ring-(--color-pmro) focus:border-(--color-pmro)"
            />
            <svg
              class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-(--color-text-muted)"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
          </div>
        </div>
        <div>
          <label class="block text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
            Período Início
          </label>
          <input
            v-model="periodoInicio"
            type="date"
            :min="dataMinimaLancamento"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 text-sm bg-(--color-background) focus:outline-none focus:ring-1 focus:ring-(--color-pmro) focus:border-(--color-pmro)"
          />
        </div>
        <div>
          <label class="block text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
            Período Fim
          </label>
          <input
            v-model="periodoFim"
            type="date"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 text-sm bg-(--color-background) focus:outline-none focus:ring-1 focus:ring-(--color-pmro) focus:border-(--color-pmro)"
          />
        </div>
        <div>
          <label class="block text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
            BPM / Organização
          </label>
          <select
            v-model="organizacaoSelecionada"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 text-sm bg-(--color-background) focus:outline-none focus:ring-1 focus:ring-(--color-pmro) focus:border-(--color-pmro)"
          >
            <option value="">Todos</option>
            <option v-for="op in organizacoesUnicas" :key="op" :value="op">{{ op }}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
            CRP
          </label>
          <select
            v-model="filtroCRP"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 text-sm bg-(--color-background) focus:outline-none focus:ring-1 focus:ring-(--color-pmro) focus:border-(--color-pmro)"
          >
            <option value="">Todos</option>
            <option v-for="c in crpsUnicos" :key="c" :value="c">{{ c }}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
            Policiamento Empregado
          </label>
          <select
            v-model="filtroPoliciamento"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 text-sm bg-(--color-background) focus:outline-none focus:ring-1 focus:ring-(--color-pmro) focus:border-(--color-pmro)"
          >
            <option value="">Todos</option>
            <option v-for="p in policiamentosUnicos" :key="p" :value="p">{{ p }}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
            Tipo de Recurso
          </label>
          <select
            v-model="filtroTipoRecurso"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 text-sm bg-(--color-background) focus:outline-none focus:ring-1 focus:ring-(--color-pmro) focus:border-(--color-pmro)"
          >
            <option value="">Todos</option>
            <option v-for="t in tiposRecursoUnicos" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
            Área
          </label>
          <select
            v-model="filtroArea"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 text-sm bg-(--color-background) focus:outline-none focus:ring-1 focus:ring-(--color-pmro) focus:border-(--color-pmro)"
          >
            <option value="">Todas</option>
            <option v-for="a in areasUnicas" :key="a" :value="a">{{ a }}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
            Município/Distrito
          </label>
          <select
            v-model="filtroMunicipio"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 text-sm bg-(--color-background) focus:outline-none focus:ring-1 focus:ring-(--color-pmro) focus:border-(--color-pmro)"
          >
            <option value="">Todos</option>
            <option v-for="m in municipiosUnicos" :key="m" :value="m">{{ m }}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
            Órgão Demandante
          </label>
          <select
            v-model="filtroOrgao"
            class="w-full border border-(--color-border) rounded-lg px-3 py-2 text-sm bg-(--color-background) focus:outline-none focus:ring-1 focus:ring-(--color-pmro) focus:border-(--color-pmro)"
          >
            <option value="">Todos</option>
            <option v-for="o in orgaosUnicos" :key="o" :value="o">{{ o }}</option>
          </select>
        </div>
      </div>
    </div>

    <!-- KPI Row 1: Financial -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div
        class="card p-5 rounded-xl border border-(--color-border-subtle) bg-(--color-surface) flex items-center gap-4"
      >
        <div
          class="w-11 h-11 rounded-lg bg-(--color-pmro)/10 flex items-center justify-center flex-shrink-0"
        >
          <svg class="w-5 h-5 text-(--color-pmro)" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
        </div>
        <div class="min-w-0">
          <p class="text-xs font-medium text-(--color-text-muted) uppercase tracking-wider truncate">
            Recurso Financeiro Empregado
          </p>
          <p class="text-xl font-bold text-(--color-text-primary) truncate">
            {{ formatCurrency(totalRecurso) }}
          </p>
        </div>
      </div>

      <div
        class="card p-5 rounded-xl border border-(--color-border-subtle) bg-(--color-surface) flex items-center gap-4"
      >
        <div
          class="w-11 h-11 rounded-lg bg-(--color-pmro-blue)/10 flex items-center justify-center flex-shrink-0"
        >
          <svg class="w-5 h-5 text-(--color-pmro-blue)" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
            />
          </svg>
        </div>
        <div class="min-w-0">
          <p class="text-xs font-medium text-(--color-text-muted) uppercase tracking-wider truncate">
            Custo Médio por Dia
          </p>
          <p class="text-xl font-bold text-(--color-text-primary) truncate">
            {{ formatCurrency(custoPorDia) }}
          </p>
          <p class="text-xs text-(--color-text-muted) mt-0.5">Recurso ÷ Total de Dias</p>
        </div>
      </div>

      <div
        class="card p-5 rounded-xl border border-(--color-border-subtle) bg-(--color-surface) flex items-center gap-4"
      >
        <div
          class="w-11 h-11 rounded-lg bg-(--color-pmro-accent)/10 flex items-center justify-center flex-shrink-0"
        >
          <svg
            class="w-5 h-5 text-(--color-pmro-accent)"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
        </div>
        <div class="min-w-0">
          <p class="text-xs font-medium text-(--color-text-muted) uppercase tracking-wider truncate">
            Custo Médio por Policial
          </p>
          <p class="text-xl font-bold text-(--color-text-primary) truncate">
            {{ formatCurrency(custoPorEfetivo) }}
          </p>
          <p class="text-xs text-(--color-text-muted) mt-0.5">Recurso ÷ Efetivo</p>
        </div>
      </div>
    </div>

    <!-- KPI Row 2: Operational -->
    <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
      <div class="card p-4 rounded-xl border border-(--color-border-subtle) bg-(--color-surface) text-center">
        <p class="text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
          Total de Operações
        </p>
        <p class="text-2xl font-bold text-(--color-pmro)">{{ totalOperacoes }}</p>
      </div>
      <div class="card p-4 rounded-xl border border-(--color-border-subtle) bg-(--color-surface) text-center">
        <p class="text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
          Total de Policiais
        </p>
        <p class="text-2xl font-bold text-(--color-pmro)">{{ totalEfetivo.toLocaleString("pt-BR") }}</p>
      </div>
      <div class="card p-4 rounded-xl border border-(--color-border-subtle) bg-(--color-surface) text-center">
        <p class="text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
          Total de Viaturas
        </p>
        <p class="text-2xl font-bold text-(--color-pmro)">{{ totalViaturas.toLocaleString("pt-BR") }}</p>
      </div>
      <div class="card p-4 rounded-xl border border-(--color-border-subtle) bg-(--color-surface) text-center">
        <p class="text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
          Total de Dias
        </p>
        <p class="text-2xl font-bold text-(--color-pmro)">{{ totalDias.toLocaleString("pt-BR") }}</p>
      </div>
      <div class="card p-4 rounded-xl border border-(--color-border-subtle) bg-(--color-surface) text-center">
        <p class="text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
          Municípios/Distritos
        </p>
        <p class="text-2xl font-bold text-(--color-pmro)">{{ totalMunicipios }}</p>
      </div>
      <div class="card p-4 rounded-xl border border-(--color-border-subtle) bg-(--color-surface) text-center">
        <p class="text-xs font-medium text-(--color-text-muted) uppercase tracking-wider mb-1">
          Órgãos Demandantes
        </p>
        <p class="text-2xl font-bold text-(--color-pmro)">{{ totalOrgaos }}</p>
      </div>
    </div>

    <!-- Charts Row -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="card p-6 rounded-xl border border-(--color-border-subtle) bg-(--color-surface)">
        <h2 class="text-base font-semibold text-(--color-text-primary) mb-4">Operações por Mês</h2>
        <div class="flex items-end justify-between h-36 gap-1">
          <div v-for="item in porMes" :key="item.mes" class="flex flex-col items-center flex-1">
            <span class="text-xs text-(--color-text-muted) mb-0.5">{{ item.total > 0 ? item.total : "" }}</span>
            <div
              class="w-full bg-(--color-pmro) rounded-t transition-all duration-300"
              :style="{
                height: `${(item.total / maxPorMes) * 110}px`,
                minHeight: item.total > 0 ? '4px' : '0',
              }"
            ></div>
            <span class="text-xs text-(--color-text-muted) mt-1">{{ item.mes }}</span>
          </div>
        </div>
      </div>

      <div class="card p-6 rounded-xl border border-(--color-border-subtle) bg-(--color-surface)">
        <h2 class="text-base font-semibold text-(--color-text-primary) mb-4">Operações por Área</h2>
        <div class="space-y-3">
          <div v-for="item in porArea" :key="item.area" class="flex items-center gap-3">
            <span class="text-xs text-(--color-text-secondary) w-36 truncate font-medium" :title="item.area">{{
              item.area
            }}</span>
            <div class="flex-1 h-6 bg-(--color-surface-elevated) rounded-full overflow-hidden">
              <div
                class="h-full bg-(--color-pmro) rounded-full transition-all duration-300 flex items-center justify-end pr-2"
                :style="{
                  width: `${pct(item.count, totalOperacoes)}%`,
                  minWidth: item.count > 0 ? '24px' : '0',
                }"
              >
                <span class="text-xs text-white font-semibold">{{ item.count }}</span>
              </div>
            </div>
            <span class="text-xs text-(--color-text-muted) w-12 text-right"
              >{{ pct(item.count, totalOperacoes).toFixed(0) }}%</span
            >
          </div>
          <p v-if="!porArea.length" class="text-sm text-(--color-text-muted) text-center py-4">Nenhum dado</p>
        </div>
      </div>

      <div class="card p-6 rounded-xl border border-(--color-border-subtle) bg-(--color-surface)">
        <h2 class="text-base font-semibold text-(--color-text-primary) mb-4">
          Operações por Tipo de Policiamento
        </h2>
        <div class="space-y-3">
          <div v-for="item in porTipo" :key="item.tipo" class="flex items-center gap-3">
            <span class="text-xs text-(--color-text-secondary) w-36 truncate" :title="item.tipo">{{
              item.tipo
            }}</span>
            <div class="flex-1 h-6 bg-(--color-surface-elevated) rounded-full overflow-hidden">
              <div
                class="h-full bg-(--color-pmro) rounded-full transition-all duration-300 flex items-center justify-end pr-2"
                :style="{
                  width: `${pct(item.count, totalOperacoes)}%`,
                  minWidth: item.count > 0 ? '24px' : '0',
                }"
              >
                <span class="text-xs text-white font-semibold"
                  >{{ pct(item.count, totalOperacoes).toFixed(0) }}%</span
                >
              </div>
            </div>
            <span class="text-xs text-(--color-text-muted) w-28 text-right truncate">{{
              formatCurrency(item.recurso)
            }}</span>
          </div>
          <p v-if="!porTipo.length" class="text-sm text-(--color-text-muted) text-center py-4">Nenhum dado</p>
        </div>
      </div>

      <div class="card p-6 rounded-xl border border-(--color-border-subtle) bg-(--color-surface)">
        <h2 class="text-base font-semibold text-(--color-text-primary) mb-4">Operações por CRP</h2>
        <div class="space-y-3">
          <div v-for="item in porTipoPorCRP" :key="item.crp" class="flex items-center gap-3">
            <span class="text-xs text-(--color-text-secondary) w-36 truncate font-medium" :title="item.crp">{{
              item.crp
            }}</span>
            <div class="flex-1 h-6 bg-(--color-surface-elevated) rounded-full overflow-hidden">
              <div
                class="h-full bg-(--color-pmro) rounded-full transition-all duration-300 flex items-center justify-end pr-2"
                :style="{
                  width: `${pct(item.count, totalOperacoes)}%`,
                  minWidth: item.count > 0 ? '24px' : '0',
                }"
              >
                <span class="text-xs text-white font-semibold">{{ item.count }}</span>
              </div>
            </div>
            <span class="text-xs text-(--color-text-muted) w-16 text-right"
              >{{ pct(item.count, totalOperacoes).toFixed(0) }}%</span
            >
          </div>
          <p v-if="!porTipoPorCRP.length" class="text-sm text-(--color-text-muted) text-center py-4">
            Nenhum dado
          </p>
        </div>
      </div>
    </div>

    <!-- Tables Row -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div class="card p-6 rounded-xl border border-(--color-border-subtle) bg-(--color-surface)">
        <h2 class="text-base font-semibold text-(--color-text-primary) mb-4">Operações por Município</h2>
        <div class="table-container !border-0 !rounded-none !shadow-none !bg-transparent !overflow-visible">
          <table class="custom-table custom-table-dense">
            <thead>
              <tr>
                <th>Município/Distrito</th>
                <th class="text-center">Operações</th>
                <th class="text-center">Total de Efetivo</th>
                <th class="text-right">Recurso Empregado</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in porMunicipio" :key="item.municipio">
                <td class="font-medium text-(--color-text-primary)">{{ item.municipio }}</td>
                <td class="text-center">
                  <span
                    class="px-2 py-0.5 bg-(--color-pmro)/10 text-(--color-pmro) rounded-full text-xs font-semibold"
                    >{{ item.count }}</span
                  >
                </td>
                <td class="text-center text-(--color-text-secondary)">{{ item.efetivo }}</td>
                <td class="text-right text-(--color-text-secondary) font-medium">
                  {{ formatCurrency(item.recurso) }}
                </td>
              </tr>
              <tr v-if="!porMunicipio.length">
                <td colspan="4" class="py-6 text-center text-(--color-text-muted) text-xs">
                  Nenhum dado encontrado
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div class="card p-6 rounded-xl border border-(--color-border-subtle) bg-(--color-surface)">
        <h2 class="text-base font-semibold text-(--color-text-primary) mb-4">Operações por BPM</h2>
        <div class="table-container !border-0 !rounded-none !shadow-none !bg-transparent !overflow-visible">
          <table class="custom-table custom-table-dense">
            <thead>
              <tr>
                <th>BPM</th>
                <th class="text-center">Operações</th>
                <th class="text-right">Recurso Empregado</th>
                <th class="text-center">Total de Efetivo</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in porOrganizacao" :key="item.org">
                <td class="font-medium text-(--color-text-primary)">{{ item.org }}</td>
                <td class="text-center">
                  <span
                    class="px-2 py-0.5 bg-(--color-pmro)/10 text-(--color-pmro) rounded-full text-xs font-semibold"
                    >{{ item.count }}</span
                  >
                </td>
                <td class="text-right text-(--color-text-secondary)">{{ formatCurrency(item.recurso) }}</td>
                <td class="text-center font-semibold text-(--color-text-secondary)">{{ item.efetivo }}</td>
              </tr>
              <tr v-if="!porOrganizacao.length">
                <td colspan="5" class="py-6 text-center text-(--color-text-muted) text-xs">
                  Nenhum dado encontrado
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Detail Table -->
    <div class="card p-6 rounded-xl border border-(--color-border-subtle) bg-(--color-surface)">
      <div class="flex items-center justify-between mb-4">
        <h2 class="text-base font-semibold text-(--color-text-primary)">Detalhamento das Operações</h2>
        <span class="text-xs text-(--color-text-muted) bg-(--color-surface-elevated) px-2 py-1 rounded-full"
          >{{ operacoesFiltradas.length }} registros</span
        >
      </div>
      <div class="overflow-x-auto">
        <table class="w-full text-sm border-collapse">
          <thead>
            <tr class="bg-(--color-surface-elevated)/50 border-b border-(--color-border-subtle)">
              <th class="px-4 py-3 text-left text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider min-w-[120px]">
                Operação
              </th>
              <th class="px-4 py-3 text-left text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider min-w-[90px]">
                Município/Distrito
              </th>
              <th class="px-4 py-3 text-left text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider min-w-[90px]">
                Data Início
              </th>
              <th class="px-4 py-3 text-right text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider w-[50px]">
                Dias
              </th>
              <th class="px-4 py-3 text-right text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider w-[55px]">
                Efetivo
              </th>
              <th class="px-4 py-3 text-right text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider w-[55px]">
                Viaturas
              </th>
              <th class="px-4 py-3 text-right text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider w-[110px]">
                Recurso
              </th>
              <th class="px-4 py-3 text-left text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider min-w-[100px]">
                BPM
              </th>
              <th class="px-4 py-3 text-left text-xs font-semibold text-(--color-text-muted) uppercase tracking-wider min-w-[100px]">
                CRP
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-(--color-border-subtle)">
            <tr
              v-for="op in operacoesFiltradas"
              :key="op.id"
              class="hover:bg-(--color-surface-elevated) transition-colors group"
            >
              <td class="px-4 py-4 text-(--color-text-primary) font-medium">
                {{ op.nomeOperacaoApoio || "-" }}
              </td>
              <td class="px-4 py-4 text-(--color-text-secondary)">
                {{ op.municipio || "-" }}
              </td>
              <td class="px-4 py-4 text-(--color-text-muted) whitespace-nowrap">
                {{ op.diaInicio ? formatDate(op.diaInicio) : "-" }}
              </td>
              <td class="px-4 py-4 text-right text-(--color-text-secondary) whitespace-nowrap">
                {{ op.totalDias }}
              </td>
              <td class="px-4 py-4 text-right text-(--color-text-secondary) font-medium whitespace-nowrap">
                {{ op.qtdeEfetivo }}
              </td>
              <td class="px-4 py-4 text-right text-(--color-text-secondary) font-medium whitespace-nowrap">
                {{ op.qtdeViaturas }}
              </td>
              <td class="px-4 py-4 text-right text-(--color-pmro-gold) font-medium">
                {{ formatCurrency(op.recursoFinanceiroEmpregado || 0) }}
              </td>
              <td class="px-4 py-4 text-(--color-text-secondary) whitespace-nowrap">
                {{ op.organizacaoPolicialMilitar || "-" }}
              </td>
              <td class="px-4 py-4 text-(--color-text-secondary) whitespace-nowrap">
                {{ op.comandoRegional || op.crp || "-" }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="operacoesFiltradas.length === 0" class="py-16 text-center">
        <div class="w-16 h-16 rounded-full bg-(--color-background) flex items-center justify-center mx-auto mb-4 text-(--color-text-muted)">
          <svg class="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 11l3-3m0 0l3 3m-3-3v12m0 0l-3 3m3-3l-3 3" />
          </svg>
        </div>
        <h3 class="text-lg font-semibold text-(--color-text-primary) mb-2">
          Nenhuma operação encontrada
        </h3>
        <p class="text-(--color-text-muted) mb-6 max-w-sm mx-auto">
          Ajuste os filtros selecionados para exibir os registros disponíveis.
        </p>
      </div>
    </div>
  </div>
</template>

<style>
@media print {
  .grid-cols-2 {
    grid-template-columns: repeat(4, 1fr) !important;
  }
  .lg\:grid-cols-2 {
    grid-template-columns: repeat(2, 1fr) !important;
  }
  .bg-\[\#1e3a5f\] {
    background-color: #1e3a5f !important;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }
  table {
    page-break-inside: auto;
  }
  tr {
    page-break-inside: avoid;
  }
  thead {
    display: table-header-group;
  }
  .space-y-6 > * + * {
    margin-top: 12pt !important;
  }
}
</style>
