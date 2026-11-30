import { endOfDay, startOfDay } from "date-fns";
import prismaClient from "../../prisma";

interface ResumeRequest {
  start_date: Date;
  end_date: Date;
}

class GetAdminResumeService {
  async execute({ start_date, end_date }: ResumeRequest) {
    let responseData = [];

    const filterDate = {
      AND: [
        {
          create_at: {
            gte: startOfDay(new Date(start_date)),
          },
        },
        {
          create_at: {
            lte: endOfDay(new Date(end_date)),
          },
        },
      ],
    };

    const ordersCount = await prismaClient.order.count({
      where: filterDate,
    });

    responseData.push({
      value: ordersCount,
      type: "number",
      name: "OS abertas nesse período",
    });

    const usersTotal = await prismaClient.user.count({
      where: {
        visible: true,
      },
    });

    responseData.push({
      value: usersTotal,
      type: "number",
      name: "Total de franqueados",
    });

    const modulesTotal = await prismaClient.module.count();

    responseData.push({
      value: modulesTotal,
      type: "number",
      name: "Módulos ativos",
    });

    const payments = await prismaClient.payment.findMany({
      where: { ...filterDate, status: "pendente" },
    });

    const paymentsValue = payments.reduce(
      (sum, payment) => sum + payment.value,
      0,
    );

    responseData.push({
      value: paymentsValue,
      type: "currency",
      name: "A receber de pagamentos",
    });

    const depositsPaid = await prismaClient.payment.findMany({
      where: {
        ...filterDate,
        status: "confirmado",
        type: "DEPOSIT",
        asaas_id: { not: null },
      },
    });

    const depositsPaidValue = depositsPaid.reduce(
      (sum, payment) => sum + (payment.value || 0),
      0,
    );

    responseData.push({
      value: depositsPaidValue,
      type: "currency",
      name: "Saldo depositado nesse período",
    });

    const depositsSent = await prismaClient.deposit.findMany({
      where: {
        ...filterDate,
        status: "confirmado",
        name: "Envio de Saldo",
      },
    });

    const depositsSentValue = depositsSent.reduce(
      (sum, deposit) => sum + (deposit.value || 0) + (deposit.bonus || 0),
      0,
    );

    responseData.push({
      value: depositsSentValue,
      type: "currency",
      name: "Saldo enviado nesse período",
    });

    const balanceUsedPayments = await prismaClient.payment.findMany({
      where: {
        ...filterDate,
        status: "confirmado",
        method: "SALDO",
      },
    });

    const balanceUsedValue = balanceUsedPayments.reduce(
      (sum, payment) => sum + (payment.value || 0),
      0,
    );

    responseData.push({
      value: balanceUsedValue,
      type: "currency",
      name: "Saldo utilizado nesse período",
    });

    const ordersOpenCount = await prismaClient.order.count({
      where: {
        ...filterDate,
        status: {
          notIn: ["finalizado", "cancelado"],
        },
      },
    });

    responseData.push({
      value: ordersOpenCount,
      type: "number",
      name: "OS em aberto nesse período",
    });

    const ordersFinish = await prismaClient.order.count({
      where: {
        AND: [
          {
            update_at: {
              gte: startOfDay(new Date(start_date)),
            },
          },
          {
            update_at: {
              lte: endOfDay(new Date(end_date)),
            },
          },
        ],
        status: "finalizado",
      },
    });

    responseData.push({
      value: ordersFinish,
      type: "number",
      name: "OS finalizadas nesse período",
    });
    const [leadsCount, leadsAssociatesCount, leadsOpenCount, leadsSentCount] =
      await Promise.all([
        prismaClient.leadMaster.count(),
        prismaClient.leadMaster.count({
          where: {
            associate_id: {
              not: null,
            },
          },
        }),
        prismaClient.leadMaster.count({
          where: {
            leads: {
              none: {},
            },
          },
        }),
        prismaClient.lead.count(),
      ]);

    responseData.push({
      value: leadsCount,
      type: "number",
      name: "Total leads",
    });

    responseData.push({
      value: leadsAssociatesCount,
      type: "number",
      name: "Leads de Associados",
    });

    responseData.push({
      value: leadsOpenCount,
      type: "number",
      name: "Leads em aberto",
    });

    responseData.push({
      value: leadsSentCount,
      type: "number",
      name: "Leads enviados",
    });

    return responseData;
  }
}

export { GetAdminResumeService };
