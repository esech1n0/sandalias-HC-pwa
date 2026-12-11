import "server-only";
import { prisma } from "@/lib/prisma";
import { lockCashRegister, lockOpenCashRegister } from "@/lib/db/locks";
import { PaymentMethod, type Prisma } from "@/generated/prisma/client";
import { parseExpenseDate } from "@/lib/expenses/date";
import { planExpenseCashUpdate } from "@/lib/expenses/cash";

export interface CreateExpenseInput {
  concept: string;
  category: string;
  amount: number;
  date?: Date | string | null;
  paymentMethod: PaymentMethod;
  description?: string | null;
  userId?: string | null;
}

export interface UpdateExpenseInput {
  id: string;
  concept: string;
  category: string;
  amount: number;
  date?: Date | string | null;
  paymentMethod: PaymentMethod;
  description?: string | null;
}

export async function createExpense(input: CreateExpenseInput) {
  const concept = input.concept.trim();
  if (!concept) throw new Error("El concepto del gasto es obligatorio.");
  if (input.amount <= 0) throw new Error("El monto del gasto debe ser mayor a cero.");

  const expenseDate = parseExpenseDate(input.date);

  return prisma.$transaction(async (tx) => {
    let openRegister = null;
    if (input.paymentMethod === "CASH") {
      await lockOpenCashRegister(tx);
      openRegister = await tx.cashRegister.findFirst({
        where: { status: "OPEN" },
      });
    }

    const expense = await tx.expense.create({
      data: {
        concept,
        category: input.category,
        amount: input.amount,
        date: expenseDate,
        paymentMethod: input.paymentMethod,
        description: input.description?.trim() || null,
        cashRegisterId: openRegister ? openRegister.id : null,
        userId: input.userId,
      },
    });

    if (input.paymentMethod === "CASH" && openRegister) {
      await tx.cashMovement.create({
        data: {
          cashRegisterId: openRegister.id,
          type: "EXPENSE",
          amount: input.amount,
          reason: expenseMovementReason(concept, input.category),
          userId: input.userId,
        },
      });

      await tx.cashRegister.update({
        where: { id: openRegister.id },
        data: {
          expensesCashTotal: { increment: input.amount },
          expectedCash: { decrement: input.amount },
        },
      });
    }

    return expense;
  });
}

export async function updateExpense(input: UpdateExpenseInput) {
  const concept = input.concept.trim();
  if (!concept) throw new Error("El concepto del gasto es obligatorio.");
  if (input.amount <= 0) throw new Error("El monto del gasto debe ser mayor a cero.");

  const expenseDate = parseExpenseDate(input.date);

  return prisma.$transaction(async (tx) => {
    const existing = await tx.expense.findUnique({
      where: { id: input.id },
    });
    if (!existing) {
      throw new Error("Gasto no encontrado.");
    }

    // Caja en la que se descontó el gasto (solo aplica a gastos en efectivo)
    let linkedRegister: { id: string; status: "OPEN" | "CLOSED" } | null = null;
    if (existing.paymentMethod === "CASH" && existing.cashRegisterId) {
      await lockCashRegister(tx, existing.cashRegisterId);
      linkedRegister = await tx.cashRegister.findUnique({
        where: { id: existing.cashRegisterId },
        select: { id: true, status: true },
      });
    }

    const plan = planExpenseCashUpdate({
      oldMethod: existing.paymentMethod,
      oldAmount: Number(existing.amount),
      linkedRegisterStatus: linkedRegister?.status ?? null,
      newMethod: input.paymentMethod,
      newAmount: input.amount,
    });

    if (plan.kind === "blocked") {
      throw new Error(plan.reason);
    }

    const newReason = expenseMovementReason(concept, input.category);
    let cashRegisterId = existing.cashRegisterId;

    if ((plan.kind === "adjust" || plan.kind === "detach") && linkedRegister) {
      const movement = await findExpenseCashMovement(tx, {
        cashRegisterId: linkedRegister.id,
        amount: Number(existing.amount),
        reason: expenseMovementReason(existing.concept, existing.category),
        createdAt: existing.createdAt,
      });

      if (plan.kind === "adjust") {
        if (movement) {
          await tx.cashMovement.update({
            where: { id: movement.id },
            data: { amount: input.amount, reason: newReason },
          });
        }
        if (plan.diff !== 0) {
          await tx.cashRegister.update({
            where: { id: linkedRegister.id },
            data: {
              expensesCashTotal: { increment: plan.diff },
              expectedCash: { decrement: plan.diff },
            },
          });
        }
      } else {
        if (movement) {
          await tx.cashMovement.delete({ where: { id: movement.id } });
        }
        await tx.cashRegister.update({
          where: { id: linkedRegister.id },
          data: {
            expensesCashTotal: { decrement: plan.refund },
            expectedCash: { increment: plan.refund },
          },
        });
        cashRegisterId = null;
      }
    }

    if (plan.kind === "attach") {
      await lockOpenCashRegister(tx);
      const openRegister = await tx.cashRegister.findFirst({
        where: { status: "OPEN" },
      });
      if (openRegister) {
        await tx.cashMovement.create({
          data: {
            cashRegisterId: openRegister.id,
            type: "EXPENSE",
            amount: plan.amount,
            reason: newReason,
            userId: existing.userId,
          },
        });
        await tx.cashRegister.update({
          where: { id: openRegister.id },
          data: {
            expensesCashTotal: { increment: plan.amount },
            expectedCash: { decrement: plan.amount },
          },
        });
        cashRegisterId = openRegister.id;
      } else {
        cashRegisterId = null;
      }
    }

    const updated = await tx.expense.update({
      where: { id: input.id },
      data: {
        concept,
        category: input.category,
        amount: input.amount,
        date: expenseDate,
        paymentMethod: input.paymentMethod,
        description: input.description?.trim() || null,
        cashRegisterId,
      },
    });

    return updated;
  });
}

function expenseMovementReason(concept: string, category: string) {
  return `Gasto: ${concept} (${category})`;
}

/**
 * El movimiento de caja no guarda el id del gasto: se ubica por caja, tipo, motivo y
 * monto, y entre los candidatos se elige el creado más cerca del gasto.
 */
async function findExpenseCashMovement(
  tx: Prisma.TransactionClient,
  where: { cashRegisterId: string; amount: number; reason: string; createdAt: Date }
) {
  const candidates = await tx.cashMovement.findMany({
    where: {
      cashRegisterId: where.cashRegisterId,
      type: "EXPENSE",
      amount: where.amount,
      reason: where.reason,
    },
  });
  if (candidates.length === 0) return null;
  const target = where.createdAt.getTime();
  return candidates.reduce((best, m) =>
    Math.abs(m.createdAt.getTime() - target) < Math.abs(best.createdAt.getTime() - target) ? m : best
  );
}

export async function getExpenses(limit: number = 50) {
  return prisma.expense.findMany({
    include: {
      user: { select: { name: true, username: true } },
    },
    orderBy: { date: "desc" },
    take: limit,
  });
}
