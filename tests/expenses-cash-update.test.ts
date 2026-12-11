import { describe, it, expect } from "vitest";
import { planExpenseCashUpdate } from "../src/lib/expenses/cash";

describe("Efecto en caja al editar un gasto", () => {
  it("un gasto con tarjeta que sigue con tarjeta no toca la caja", () => {
    expect(
      planExpenseCashUpdate({
        oldMethod: "CARD",
        oldAmount: 500,
        linkedRegisterStatus: null,
        newMethod: "CARD",
        newAmount: 800,
      })
    ).toEqual({ kind: "none" });
  });

  it("efectivo → tarjeta con caja abierta devuelve el dinero a la caja", () => {
    expect(
      planExpenseCashUpdate({
        oldMethod: "CASH",
        oldAmount: 350.5,
        linkedRegisterStatus: "OPEN",
        newMethod: "CARD",
        newAmount: 350.5,
      })
    ).toEqual({ kind: "detach", refund: 350.5 });
  });

  it("efectivo → tarjeta con caja cerrada se bloquea", () => {
    expect(
      planExpenseCashUpdate({
        oldMethod: "CASH",
        oldAmount: 200,
        linkedRegisterStatus: "CLOSED",
        newMethod: "TRANSFER",
        newAmount: 200,
      }).kind
    ).toBe("blocked");
  });

  it("con caja cerrada se permite editar concepto o categoría si el efectivo no cambia", () => {
    expect(
      planExpenseCashUpdate({
        oldMethod: "CASH",
        oldAmount: 200,
        linkedRegisterStatus: "CLOSED",
        newMethod: "CASH",
        newAmount: 200,
      })
    ).toEqual({ kind: "none" });
  });

  it("cambio de monto en efectivo con caja abierta ajusta por la diferencia", () => {
    expect(
      planExpenseCashUpdate({
        oldMethod: "CASH",
        oldAmount: 100,
        linkedRegisterStatus: "OPEN",
        newMethod: "CASH",
        newAmount: 130.25,
      })
    ).toEqual({ kind: "adjust", diff: 30.25 });
  });

  it("tarjeta → efectivo descuenta de la caja abierta", () => {
    expect(
      planExpenseCashUpdate({
        oldMethod: "CARD",
        oldAmount: 90,
        linkedRegisterStatus: null,
        newMethod: "CASH",
        newAmount: 90,
      })
    ).toEqual({ kind: "attach", amount: 90 });
  });

  it("un gasto en efectivo registrado sin caja abierta no toca ninguna caja", () => {
    expect(
      planExpenseCashUpdate({
        oldMethod: "CASH",
        oldAmount: 60,
        linkedRegisterStatus: null,
        newMethod: "CARD",
        newAmount: 60,
      })
    ).toEqual({ kind: "none" });
  });
});
