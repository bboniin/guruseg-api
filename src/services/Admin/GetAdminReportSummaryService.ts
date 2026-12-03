import { endOfDay, startOfDay } from "date-fns";
import prismaClient from "../../prisma";

interface ReportSummaryRequest {
  startDate: string;
  endDate: string;
  user_id?: string;
}

class GetAdminReportSummaryService {
  async execute({ startDate, endDate, user_id }: ReportSummaryRequest) {
    if (!startDate || !endDate) {
      throw new Error("Selecione o período do relatório");
    }

    const start = startOfDay(new Date(startDate));
    const end = endOfDay(new Date(endDate));

    const userFilter = user_id ? { user_id } : {};

    const createAtRange = {
      AND: [
        { create_at: { gte: start } },
        { create_at: { lte: end } },
      ],
    };

    const [
      pixDeposits,
      depositsSent,
      balanceUsedPayments,
      validOrders,
    ] = await Promise.all([
      prismaClient.payment.findMany({
        where: {
          ...createAtRange,
          ...userFilter,
          status: "confirmado",
          type: "DEPOSIT",
          method: "PIX",
          asaas_id: { not: null },
        },
        select: {
          id: true,
          value: true,
        },
      }),
      prismaClient.deposit.findMany({
        where: {
          ...createAtRange,
          ...userFilter,
          status: "confirmado",
          name: "Envio de Saldo",
        },
        select: {
          id: true,
          value: true,
          bonus: true,
        },
      }),
      prismaClient.payment.findMany({
        where: {
          ...createAtRange,
          ...userFilter,
          status: "confirmado",
          method: "SALDO",
        },
        select: {
          id: true,
          value: true,
        },
      }),
      prismaClient.order.findMany({
        where: {
          ...createAtRange,
          ...userFilter,
          status: {
            not: "cancelado",
          },
        },
        select: {
          id: true,
          items: {
            select: {
              name: true,
              amount: true,
              value: true,
            },
          },
        },
      }),
    ]);

    const pixDepositsValue = pixDeposits.reduce(
      (sum, item) => sum + Number(item.value || 0),
      0,
    );

    const depositsSentValue = depositsSent.reduce(
      (sum, item) => sum + Number(item.value || 0) + Number(item.bonus || 0),
      0,
    );

    const balanceUsedValue = balanceUsedPayments.reduce(
      (sum, item) => sum + Number(item.value || 0),
      0,
    );

    const servicesMap = new Map<
      string,
      {
        name: string;
        amount: number;
        totalValue: number;
        ordersCount: number;
      }
    >();

    let totalServicesAmount = 0;

    validOrders.forEach((order) => {
      const seenInOrder = new Set<string>();
      (order.items || []).forEach((item) => {
        const cleanName = String(item.name || "Serviço sem nome").trim();
        const key = cleanName.toLowerCase();
        const qty = Number(item.amount || 0);
        const unitVal = Number(item.value || 0);

        totalServicesAmount += qty;

        const existing = servicesMap.get(key) || {
          name: cleanName,
          amount: 0,
          totalValue: 0,
          ordersCount: 0,
        };

        existing.amount += qty;
        existing.totalValue += unitVal * qty;

        if (!seenInOrder.has(key)) {
          existing.ordersCount += 1;
          seenInOrder.add(key);
        }

        servicesMap.set(key, existing);
      });
    });

    const topServices = Array.from(servicesMap.values()).sort((a, b) => {
      if (b.amount !== a.amount) return b.amount - a.amount;
      return b.totalValue - a.totalValue;
    });

    return {
      paymentsBreakdown: {
        pixDeposits: {
          value: pixDepositsValue,
          count: pixDeposits.length,
        },
        depositsSent: {
          value: depositsSentValue,
          count: depositsSent.length,
        },
        balanceUsed: {
          value: balanceUsedValue,
          count: balanceUsedPayments.length,
        },
      },
      ordersAnalyzedCount: validOrders.length,
      finishedOrdersCount: validOrders.length,
      totalServicesAmount,
      topServices,
    };
  }
}

export { GetAdminReportSummaryService };
