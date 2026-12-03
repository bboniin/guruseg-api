import prismaClient from "../../prisma";

interface ReminderRequest {
  name: string;
  description?: string;
  date: Date | string;
  lead_id?: string | null;
  userId: string;
  target_user_id?: string | null;
  type?: string;
  order_id?: number | string | null;
  expiration_date?: Date | string | null;
  has_time?: boolean | string | number;
  time?: string | null;
  end_time?: string | null;
  isSubUser?: boolean;
  subUserId?: string;
}

class CreateReminderService {
  async execute({
    name,
    description,
    date,
    type,
    order_id,
    expiration_date,
    lead_id,
    userId,
    target_user_id,
    has_time,
    time,
    end_time,
    isSubUser,
    subUserId,
  }: ReminderRequest) {
    const trimmedName = String(name || "").trim();
    const parsedDate = date ? new Date(date) : null;

    if (!trimmedName || !parsedDate || Number.isNaN(parsedDate.getTime())) {
      throw new Error("Preencha nome e data do lembrete para salvar");
    }

    const validTypes = ["task", "lead", "order", "document"];
    const rawType = String(type || "task").trim().toLowerCase();
    const normalizedType = validTypes.includes(rawType) ? rawType : "task";

    const hasTime =
      has_time === true ||
      has_time === 1 ||
      (typeof has_time === "string" &&
        ["true", "1"].includes(has_time.trim().toLowerCase()));

    const normalizeTime = (value: any): string | null => {
      if (!value || typeof value !== "string") return null;
      const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
      if (!match) return null;
      const hours = Number(match[1]);
      const minutes = Number(match[2]);
      if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
      return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
    };

    const normalizedTime = hasTime ? normalizeTime(time) : null;
    const normalizedEndTime = hasTime ? normalizeTime(end_time) : null;

    if (hasTime && !normalizedTime) {
      throw new Error("Informe um horário válido no formato HH:mm");
    }

    let isAdmin = false;
    let actorId: string | null = userId || null;
    let actorName: string | null = null;
    let actorRole: "admin" | "cliente" = "cliente";

    if (isSubUser && subUserId) {
      const subUser = await prismaClient.subUser.findUnique({
        where: { id: subUserId },
        select: { id: true, name: true },
      });
      actorId = subUser?.id || subUserId;
      actorName = subUser?.name || null;
    } else if (userId) {
      const admin = await prismaClient.admin.findUnique({
        where: { id: userId },
        select: { id: true, name: true },
      });
      if (admin) {
        isAdmin = true;
        actorId = admin.id;
        actorName = admin.name || "Administrador";
        actorRole = "admin";
      } else {
        const user = await prismaClient.user.findUnique({
          where: { id: userId },
          select: { id: true, name: true },
        });
        actorId = user?.id || userId;
        actorName = user?.name || null;
      }
    }

    const parsedOrderId =
      order_id !== undefined && order_id !== null && order_id !== ""
        ? Number(order_id)
        : null;

    let ownerUserId = isAdmin ? String(target_user_id || "").trim() : userId;

    if (isAdmin && !ownerUserId && normalizedType === "lead" && lead_id) {
      const leadOwner = await prismaClient.lead.findUnique({
        where: { id: lead_id },
        select: { user_id: true },
      });
      if (leadOwner?.user_id) {
        ownerUserId = leadOwner.user_id;
      }
    }

    if (
      isAdmin &&
      !ownerUserId &&
      normalizedType === "order" &&
      parsedOrderId &&
      !Number.isNaN(parsedOrderId)
    ) {
      const orderOwner = await prismaClient.order.findUnique({
        where: { id: parsedOrderId },
        select: { user_id: true },
      });
      if (orderOwner?.user_id) {
        ownerUserId = orderOwner.user_id;
      }
    }

    if (!ownerUserId) {
      throw new Error("Selecione o franqueado destinatário do lembrete");
    }

    if (isAdmin) {
      const targetUser = await prismaClient.user.findUnique({
        where: { id: ownerUserId },
        select: { id: true },
      });

      if (!targetUser) {
        throw new Error("Franqueado destinatário não encontrado");
      }
    }

    let resolvedLeadId: string | null = null;
    if (normalizedType === "lead") {
      if (!lead_id) {
        throw new Error("Selecione o lead para vincular ao lembrete");
      }

      const lead = await prismaClient.lead.findFirst({
        where: {
          id: lead_id,
          user_id: ownerUserId,
        },
      });

      if (!lead) {
        throw new Error("Lead não encontrado para este franqueado");
      }

      resolvedLeadId = lead.id;
    }

    let resolvedOrderId: number | null = null;
    if (normalizedType === "order") {
      if (!parsedOrderId || Number.isNaN(parsedOrderId)) {
        throw new Error("Selecione a OS para vincular ao lembrete");
      }

      const order = await prismaClient.order.findFirst({
        where: {
          id: parsedOrderId,
          user_id: ownerUserId,
        },
      });

      if (!order) {
        throw new Error("OS não encontrada para este franqueado");
      }

      resolvedOrderId = order.id;
    }

    const parsedExpirationDate =
      expiration_date && !Number.isNaN(new Date(expiration_date).getTime())
        ? new Date(expiration_date)
        : null;

    const reminder = await prismaClient.reminder.create({
      data: {
        name: trimmedName,
        date: parsedDate,
        description: String(description || ""),
        lead_id: resolvedLeadId,
        type: normalizedType,
        user_id: ownerUserId,
        order_id: resolvedOrderId,
        expiration_date: parsedExpirationDate,
        has_time: hasTime,
        time: normalizedTime,
        end_time: normalizedEndTime,
        created_by_id: actorId,
        created_by_name: actorName,
        created_by_role: actorRole,
        confirm: false,
      },
      include: {
        lead: {
          include: {
            contracts: true,
            reminders: true,
            user: {
              select: { id: true, name: true, email: true, photo: true },
            },
            leadMaster: {
              include: {
                associate: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    phone_number: true,
                  },
                },
              },
            },
          },
        },
        order: {
          select: {
            id: true,
            name: true,
            status: true,
            type: true,
            delivery_date: true,
            enterprise: {
              select: { id: true, razao_social: true, nome_fantasia: true },
            },
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone_number: true,
            photo: true,
            category: true,
          },
        },
      },
    });

    return reminder;
  }
}

export { CreateReminderService };
