import { getCurrentUser } from "@/lib/auth/dal";
import { getSalesHistory } from "@/services/sales";
import { getNotifications, getUnreadNotificationsCount } from "@/services/notifications";
import { Header } from "@/components/Header";
import { SalesHistoryViewer } from "@/components/consultas/SalesHistoryViewer";

export default async function ConsultasPage() {
  const user = await getCurrentUser();
  const isEmployee = user?.username?.toLowerCase() === "empleado";
  const sales = await getSalesHistory(50);
  const notifications = await getNotifications();
  const unreadCount = await getUnreadNotificationsCount();

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950">
      <Header
        userName={user?.name || user?.username || "Administrador"}
        isEmployee={isEmployee}
        notifications={notifications.map((n) => ({
          ...n,
          createdAt: n.createdAt.toISOString(),
        }))}
        unreadCount={unreadCount}
      />
      <main className="flex-1 flex flex-col overflow-y-auto pb-20 md:pb-0">
        <SalesHistoryViewer
          isEmployee={isEmployee}
          sales={sales.map((s) => ({
            ...s,
            status: s.status,
            cancelledAt: s.cancelledAt ? s.cancelledAt.toISOString() : null,
            cancelledReason: s.cancelledReason,
            cancelledBy: s.cancelledBy ? { name: s.cancelledBy.name, username: s.cancelledBy.username } : null,
            subtotal: Number(s.subtotal),
            discountValue: s.discountValue !== null ? Number(s.discountValue) : null,
            discountAmount: Number(s.discountAmount),
            total: Number(s.total),
            totalCost: isEmployee ? 0 : Number(s.totalCost),
            grossProfit: isEmployee ? 0 : Number(s.grossProfit),
            cardCommissionRate: Number(s.cardCommissionRate),
            cardCommissionAmount: Number(s.cardCommissionAmount),
            netReceivedAmount: s.netReceivedAmount !== null ? Number(s.netReceivedAmount) : null,
            createdAt: s.createdAt.toISOString(),
            items: s.items.map((i) => ({
              ...i,
              originalPrice: Number(i.originalPrice),
              unitPrice: Number(i.unitPrice),
              discountValue: i.discountValue !== null ? Number(i.discountValue) : null,
              discountAmount: Number(i.discountAmount),
              unitCost: isEmployee ? 0 : Number(i.unitCost),
              subtotal: Number(i.subtotal),
              totalCost: isEmployee ? 0 : Number(i.totalCost),
              profit: isEmployee ? 0 : Number(i.profit),
            })),
            payments: s.payments.map((p) => ({
              ...p,
              amount: Number(p.amount),
              receivedAmount: p.receivedAmount !== null ? Number(p.receivedAmount) : null,
              changeGiven: p.changeGiven !== null ? Number(p.changeGiven) : null,
              commissionRate: p.commissionRate !== null ? Number(p.commissionRate) : null,
              commissionAmount: p.commissionAmount !== null ? Number(p.commissionAmount) : null,
              netAmount: p.netAmount !== null ? Number(p.netAmount) : null,
            })),
            user: s.user ? { name: s.user.name, username: s.user.username } : null,
          }))}
        />
      </main>
    </div>
  );
}
