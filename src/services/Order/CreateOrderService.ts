import { addMonths, format } from "date-fns";
import prismaClient from "../../prisma";
import { GetCouponService } from "../Coupon/GetCouponService";
import { RescueCouponService } from "../Coupon/RescueCouponService";

interface OrderRequest {
  observation: string;
  userId: string;
  name: string;
  company_id: string;
  renewal_form_id?: string | null;
  enterprise_id: string;
  sector: string;
  code: string;
  reminder: boolean;
  collaborators: number;
  items: Array<[]>;
  type: string;
  delivery_time?: number;
  acquisition_channel: string;
}

class CreateOrderService {
  async execute({
    observation,
    userId,
    name,
    items,
    sector,
    company_id,
    renewal_form_id,
    collaborators,
    code,
    reminder,
    type,
    delivery_time,
    acquisition_channel,
    enterprise_id,
  }: OrderRequest) {
    if (
      items.length == 0 ||
      !userId ||
      !sector ||
      !collaborators ||
      !enterprise_id ||
      !acquisition_channel
    ) {
      throw new Error("Preencha todos os campos.");
    }

    const user = await prismaClient.user.findFirst({
      where: {
        id: userId,
        type: "cliente",
      },
    });

    if (!user) {
      throw new Error("Franqueado não encontrado");
    }

    let validRenewalForm: any = null;
    if (type == "renovacao") {
      if (!renewal_form_id) {
        throw new Error(
          "Para OS de renovação, é obrigatório vincular um Formulário de Renovação.",
        );
      }

      validRenewalForm = await prismaClient.renewalForm.findUnique({
        where: { id: renewal_form_id },
      });

      if (!validRenewalForm) {
        throw new Error("Formulário de renovação não encontrado.");
      }

      if (validRenewalForm.order_id) {
        throw new Error(
          `Este formulário de renovação já foi utilizado na OS #${validRenewalForm.order_id} e não pode mais ser usado.`,
        );
      }

      if (validRenewalForm.has_new_sector && !company_id) {
        throw new Error(
          "O formulário de renovação indica Novo Setor. É obrigatório vincular também o Formulário de Levantamento na OS.",
        );
      }
    }

    const final_delivery_time =
      delivery_time !== undefined ? Number(delivery_time) : 5;

    const urgencyPrices = {
      1: 147,
      2: 137,
      3: 127,
      4: 107,
      5: 0,
    };

    let final_value_urgent = 0;
    if (sector === "Serviços de segurança do Trabalho") {
      final_value_urgent = urgencyPrices[final_delivery_time] ?? 0;
    }
    const final_urgent = final_value_urgent > 0;

    let calcDate = new Date();
    let addedDays = 0;
    while (addedDays < final_delivery_time) {
      calcDate.setDate(calcDate.getDate() + 1);
      const dayOfWeek = calcDate.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        addedDays++;
      }
    }
    const final_delivery_date = calcDate;

    let totalValue = final_urgent ? final_value_urgent : 0;
    let totalServices = final_urgent ? 1 : 0;

    await Promise.all(
      await items.map(async (data) => {
        totalValue += data["value"] * data["amount"];
        totalServices += data["amount"];
      }),
    );

    if (!code && totalValue > user.balance) {
      throw new Error("Saldo insuficiente para solicitar esses serviços");
    }

    let coupon = null;
    let valueDiscount = 0;

    if (code) {
      const getCouponService = new GetCouponService();

      coupon = await getCouponService.execute({
        code,
        userId,
        value: totalValue,
      });

      if (coupon.type == "FIXED") {
        valueDiscount = coupon.value;
      } else {
        valueDiscount = totalValue * (coupon.value / 100);
      }

      totalValue -= valueDiscount;

      if (totalValue > user.balance) {
        throw new Error("Saldo insuficiente para solicitar esses serviços");
      }
    }

    const order = await prismaClient.order.create({
      data: {
        observation: observation,
        user_id: userId,
        month: format(new Date(), "yyyy-MM"),
        name: name,
        company_id: company_id,
        renewal_form_id:
          type == "renovacao" && renewal_form_id ? renewal_form_id : "",
        enterprise_id: enterprise_id,
        sector: sector,
        urgent: final_urgent,
        delivery_time: final_delivery_time,
        delivery_date: final_delivery_date,
        acquisition_channel: acquisition_channel,
        collaborators: collaborators,
        status: "pendente",
        type: type == "renovacao" ? "renovacao" : "elaboracao",
        status_payment: "confirmado",
      },
      include: {
        user: true,
      },
    });

    if (coupon) {
      const rescueCouponService = new RescueCouponService();

      await rescueCouponService.execute({
        coupon,
        userId,
        orderId: order.id,
        value: valueDiscount,
      });
    }

    const payment = await prismaClient.payment.create({
      data: {
        value: totalValue,
        order_id: order.id,
        status: "confirmado",
        user_id: userId,
        type: "OS",
        method: "SALDO",
      },
    });

    await prismaClient.order.update({
      where: {
        id: order.id,
      },
      data: {
        payment_id: payment.id,
      },
    });

    await prismaClient.user.update({
      where: {
        id: user.id,
      },
      data: {
        balance: parseFloat((user.balance - totalValue).toFixed(2)),
      },
    });

    if (company_id) {
      await prismaClient.company.update({
        where: {
          id: company_id,
        },
        data: {
          order_id: order.id,
        },
      });
    }

    if (type == "renovacao" && validRenewalForm?.id) {
      await prismaClient.renewalForm.update({
        where: {
          id: validRenewalForm.id,
        },
        data: {
          order_id: order.id,
        },
      });
    }

    order["items"] = [];

    await Promise.all(
      await items.map(async (data) => {
        const itemOrder = await prismaClient.item.create({
          data: {
            amount: data["amount"],
            order_id: order.id,
            name: data["name"],
            value: data["value"],
            commission: data["commission"],
            description: data["description"],
          },
        });
        order["items"].push(itemOrder);
      }),
    );

    if (final_urgent) {
      const itemOrder = await prismaClient.item.create({
        data: {
          amount: 1,
          order_id: order.id,
          name: "Taxa de Urgência",
          value: final_value_urgent,
          commission: final_value_urgent * 0.1,
          description: "OS finalizada de acordo com prazo selecionado",
        },
      });
      order["items"].push(itemOrder);
    }

    if (reminder) {
      await prismaClient.reminder.create({
        data: {
          name: name,
          date: addMonths(new Date(), 9),
          description:
            "Lembrete para 3 meses antes para iniciar renovação da documentação dessa OS",
          type: "order",
          user_id: userId,
          order_id: order.id,
          expiration_date: addMonths(new Date(), 12),
          confirm: false,
        },
      });
    }

    order["totalValue"] = totalValue;
    order["totalServices"] = totalServices;

    return order;
  }
}

export { CreateOrderService };
