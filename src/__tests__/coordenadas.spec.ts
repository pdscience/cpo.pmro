import { describe, expect, it } from "vitest";

import {
  CHAVE_NAO_INFORMADO,
  encontrarChaveMunicipio,
  localidadesEspeciaisRO,
} from "@/utils/coordenadas";

describe("encontrarChaveMunicipio", () => {
  it.each([
    ["ALVORADO D'OESTE", "Alvorada d'Oeste"],
    ["GOVERNADOR JORGE TERIXEIRA", "Governador Jorge Teixeira"],
    ["CANDEIAS DOS JAMARI", "Candeias do Jamari"],
    ["ROLIM DE MOURA DO GUARPORÉ", "Rolim de Moura do Guaporé"],
    ["PALMARES", "Palmares D'Oeste"],
    ["BOM FUTURO (GARIMPO)", "Bom Futuro"],
    ["NOVA MAMORÉ (Igarapé Lage e Igarapé Ribeirão)", "Nova Mamoré"],
    ["NOVA MUTUM", "Nova Mutum-Paraná"],
    ["MUTUM-PARANÁ", "Nova Mutum-Paraná"],
    ["ESPIGÃO D'OESTE", "Espigão d'Oeste"],
    ["GUAJARÁ MIRIM", "Guajará-Mirim"],
  ])("resolve a grafia %s como %s", (entrada, esperado) => {
    expect(encontrarChaveMunicipio(entrada)).toBe(esperado);
  });

  it.each([
    ["ITINERANTE", "Itinerante"],
    ["VALE DO GUAPORÉ", "Vale do Guaporé"],
    ["PARNA MAPINGUARI", "Parna Mapinguari"],
    ["FLONA BOM FUTURO", "Flona Bom Futuro"],
    ["FRONTEIRA CENTRAL (BR-429)", "Fronteira Central (BR-429)"],
    ["NÃO INFORMADO", CHAVE_NAO_INFORMADO],
  ])("resolve a localidade especial %s como %s", (entrada, esperado) => {
    expect(encontrarChaveMunicipio(entrada)).toBe(esperado);
  });

  it("mantém coordenadas válidas para todas as localidades especiais", () => {
    const entradas = Object.values(localidadesEspeciaisRO);
    expect(entradas.length).toBeGreaterThan(0);
    for (const localidade of entradas) {
      expect(localidade.coords).toHaveLength(2);
      expect(Number.isFinite(localidade.coords[0])).toBe(true);
      expect(Number.isFinite(localidade.coords[1])).toBe(true);
    }
    expect(localidadesEspeciaisRO[CHAVE_NAO_INFORMADO]).toBeDefined();
  });
});
