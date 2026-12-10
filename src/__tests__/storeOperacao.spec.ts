import { beforeEach, describe, expect, it } from "vitest";

import { createPinia, setActivePinia } from "pinia";
import { useOperacaoStore } from "@/stores/operacao";

beforeEach(() => {
  localStorage.clear();
  setActivePinia(createPinia());
});

describe("ultimaAtualizacao", () => {
  it("guarda a data em memória e no localStorage", () => {
    const store = useOperacaoStore();
    store.marcarAtualizacao(new Date("2026-12-09T14:30:00.000Z"));
    expect(store.ultimaAtualizacao).toBe("2026-12-09T14:30:00.000Z");
    expect(localStorage.getItem("cpo_ultima_atualizacao")).toBe(
      "2026-12-09T14:30:00.000Z",
    );
  });
});
