import { onBeforeUnmount, ref, watch, type Ref } from "vue";

export function useContagemAnimada(
  alvo: () => number,
  duracaoMs = 600,
): Ref<number> {
  const exibido = ref(alvo());
  let frame: number | null = null;

  const semAnimacao = () =>
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const cancelar = () => {
    if (frame !== null && typeof cancelAnimationFrame === "function") {
      cancelAnimationFrame(frame);
    }
    frame = null;
  };

  const animar = () => {
    cancelar();
    const destino = alvo();

    if (semAnimacao() || typeof requestAnimationFrame !== "function") {
      exibido.value = destino;
      return;
    }

    const inicio = performance.now();
    const passo = (agora: number) => {
      const progresso = Math.min((agora - inicio) / duracaoMs, 1);
      exibido.value = destino * progresso;
      if (progresso < 1) {
        frame = requestAnimationFrame(passo);
      } else {
        frame = null;
      }
    };

    frame = requestAnimationFrame(passo);
  };

  watch(alvo, animar);
  onBeforeUnmount(cancelar);

  return exibido;
}
