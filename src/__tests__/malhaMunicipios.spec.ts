import { describe, expect, it } from "vitest";

import malha from "@/assets/municipios-ro.json";

describe("malha municipal de Rondônia", () => {
  it("contém os 52 municípios com nome, código e geometria", () => {
    expect(malha.type).toBe("FeatureCollection");
    expect(malha.features).toHaveLength(52);

    const nomes = malha.features.map((feature) => feature.properties.nome);
    expect(new Set(nomes).size).toBe(52);
    expect(nomes).toContain("Porto Velho");
    expect(nomes).toContain("Espigão D'Oeste");

    expect(
      malha.features.every(
        (feature) => feature.geometry.coordinates.length > 0,
      ),
    ).toBe(true);
    expect(
      malha.features.every((feature) =>
        /^\d{7}$/.test(feature.properties.codigo),
      ),
    ).toBe(true);
  });
});
