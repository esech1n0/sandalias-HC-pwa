import { describe, it, expect } from "vitest";
import {
  isChristmasSeason,
  parseChristmasPreference,
  shouldShowChristmas,
} from "@/lib/seasonal/christmas";

describe("Decoración navideña - temporada y preferencia", () => {
  it("La temporada inicia el 1 de diciembre", () => {
    expect(isChristmasSeason(new Date(2026, 10, 30, 23, 59))).toBe(false);
    expect(isChristmasSeason(new Date(2026, 11, 1, 0, 0))).toBe(true);
  });

  it("Todo diciembre está dentro de la temporada", () => {
    expect(isChristmasSeason(new Date(2026, 11, 24))).toBe(true);
    expect(isChristmasSeason(new Date(2026, 11, 31, 23, 59))).toBe(true);
  });

  it("La temporada termina el 6 de enero (Día de Reyes)", () => {
    expect(isChristmasSeason(new Date(2027, 0, 1))).toBe(true);
    expect(isChristmasSeason(new Date(2027, 0, 6, 23, 59))).toBe(true);
    expect(isChristmasSeason(new Date(2027, 0, 7, 0, 0))).toBe(false);
  });

  it("Fuera de temporada no se decora", () => {
    expect(isChristmasSeason(new Date(2026, 6, 15))).toBe(false);
    expect(shouldShowChristmas(new Date(2026, 6, 15), true)).toBe(false);
  });

  it("La decoración está activada por defecto y solo se apaga con 'off'", () => {
    expect(parseChristmasPreference(null)).toBe(true);
    expect(parseChristmasPreference("on")).toBe(true);
    expect(parseChristmasPreference("off")).toBe(false);
  });

  it("El botón de Configuración (preferencia apagada) quita la decoración aun en temporada", () => {
    const navidad = new Date(2026, 11, 20);
    expect(shouldShowChristmas(navidad, true)).toBe(true);
    expect(shouldShowChristmas(navidad, false)).toBe(false);
  });
});
