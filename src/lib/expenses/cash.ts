import { roundMoney } from "../money";

// ==============================================================================
// Efecto en caja al editar un gasto
// Solo un gasto en EFECTIVO ligado a una caja descuenta dinero físico. Al editarlo
// hay que mantener la caja, su movimiento "Gasto: ..." y sus totales en sintonía.
// ==============================================================================

export type ExpensePaymentMethod = "CASH" | "CARD" | "TRANSFER";

export interface ExpenseCashUpdateInput {
  oldMethod: ExpensePaymentMethod;
  oldAmount: number;
  /** Estado de la caja a la que está ligado el gasto (null si no está ligado a ninguna). */
  linkedRegisterStatus: "OPEN" | "CLOSED" | null;
  newMethod: ExpensePaymentMethod;
  newAmount: number;
}

export type ExpenseCashPlan =
  /** La edición no toca la caja. */
  | { kind: "none" }
  /** Sigue en efectivo en una caja abierta: ajustar movimiento y totales por `diff`. */
  | { kind: "adjust"; diff: number }
  /** Deja de ser efectivo: quitar el movimiento y devolver `refund` a la caja abierta. */
  | { kind: "detach"; refund: number }
  /** Pasa a efectivo: descontar `amount` de la caja abierta actual (si hay una). */
  | { kind: "attach"; amount: number }
  /** No se permite: el dinero ya se descontó en una caja cerrada. */
  | { kind: "blocked"; reason: string };

export function planExpenseCashUpdate(input: ExpenseCashUpdateInput): ExpenseCashPlan {
  const linked = input.oldMethod === "CASH" && input.linkedRegisterStatus !== null;

  if (!linked) {
    if (input.newMethod === "CASH" && input.oldMethod !== "CASH") {
      return { kind: "attach", amount: roundMoney(input.newAmount) };
    }
    return { kind: "none" };
  }

  const oldCash = roundMoney(input.oldAmount);
  const newCash = input.newMethod === "CASH" ? roundMoney(input.newAmount) : 0;
  const diff = roundMoney(newCash - oldCash);

  if (input.linkedRegisterStatus === "CLOSED") {
    if (diff === 0) return { kind: "none" };
    return {
      kind: "blocked",
      reason:
        "Este gasto se descontó en efectivo de una caja que ya está cerrada. No se puede cambiar su monto ni su método de pago; registra un ajuste en la caja actual si es necesario.",
    };
  }

  if (input.newMethod === "CASH") {
    return { kind: "adjust", diff };
  }
  return { kind: "detach", refund: oldCash };
}
