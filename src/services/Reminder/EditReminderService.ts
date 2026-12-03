import prismaClient from "../../prisma";

interface ReminderRequest {
  name: string;
  description?: string;
  date: Date | string;
  expiration_date?: Date | string | null;
  has_time?: boolean | string | number;
  time?: string | null;
  end_time?: string | null;
  type?: string;
  lead_id?: string | null;
  order_id?: number | string | null;
  id: string;
  userId: string;
  isSubUser?: boolean;
  subUserId?: string;
}

class EditReminderService {
  async execute({
    description,
    date,
    expiration_date,
    has_time,
    time,
    end_time,
    type,
    lead_id,
    order_id,
    userId,
    name,
    id,
    isSubUser,
  }: ReminderRequest) {
    let isAdmin = false;
    if (!isSubUser && userId) {
      const admin = await prismaClient.admin.findUnique({
        where: { id: userId },
        select: { id: true },
      });
      isAdmin = Boolean(admin);
    }

    const reminderGet = await prismaClient.reminder.findFirst({
      where: isAdmin
        ? { id }
        : {
            id,
            user_id: userId,
          },
    });

    if (!reminderGet) {
      throw new Error("Lembrete não encontrado");
    }

    const trimmedName = String(name || "").trim();
    const parsedDate = date ? new Date(date) : null;

    if (!trimmedName || !parsedDate || Number.isNaN(parsedDate.getTime())) {
      throw new Error("Preencha nome e data do lembrete para salvar");
    }

    const nextHasTime =
      has_time !== undefined
        ? has_time === true ||
          has_time === 1 ||
          (typeof has_time === "string" &&
            ["true", "1"].includes(has_time.trim().toLowerCase()))
        : Boolean(reminderGet.has_time);

    const normalizeTime = (value: any): string | null => {
      if (!value || typeof value !== "string") return null;
      const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
      if (!match) return null;
      const hours = Number(match[1]);
      const minutes = Number(match[2]);
      if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
      return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
    };

    const nextTime = nextHasTime
      ? normalizeTime(time !== undefined ? time : reminderGet.time)
      : null;

    const nextEndTime = nextHasTime
      ? normalizeTime(end_time !== undefined ? end_time : reminderGet.end_time)
      : null;

    if (nextHasTime && !nextTime) {
      throw new Error("Informe um horário válido no formato HH:mm");
    }

    const validTypes = ["task", "lead", "order", "document"];
    const rawType = type ? String(type).trim().toLowerCase() : "";
    const nextType = rawType
      ? validTypes.includes(rawType)
        ? rawType
        : "task"
      : reminderGet.type || "task";

    let nextLeadId = reminderGet.lead_id;
    let nextOrderId = reminderGet.order_id;

    if (nextType === "lead") {
      const targetLeadId =
        lead_id !== undefined ? lead_id : reminderGet.lead_id;
      if (!targetLeadId) {
        throw new Error("Selecione o lead para vincular ao lembrete");
      }
      const lead = await prismaClient.lead.findFirst({
        where: {
          id: targetLeadId,
          user_id: reminderGet.user_id,
        },
      });
      if (!lead) {
        throw new Error("Lead não encontrado para este franqueado");
      }
      nextLeadId = lead.id;
      nextOrderId = null;
    } else if (nextType === "order") {
      const rawOrderId =
        order_id !== undefined ? order_id : reminderGet.order_id;
      const parsedOrderId = rawOrderId ? Number(rawOrderId) : null;
      if (!parsedOrderId || Number.isNaN(parsedOrderId)) {
        throw new Error("Selecione a OS para vincular ao lembrete");
      }
      const order = await prismaClient.order.findFirst({
        where: {
          id: parsedOrderId,
          user_id: reminderGet.user_id,
        },
      });
      if (!order) {
        throw new Error("OS não encontrada para este franqueado");
      }
      nextOrderId = order.id;
      nextLeadId = null;
    } else {
      nextLeadId = null;
      nextOrderId = null;
    }

    const nextExpirationDate =
      expiration_date !== undefined
        ? expiration_date && !Number.isNaN(new Date(expiration_date).getTime())
          ? new Date(expiration_date)
          : null
        : reminderGet.expiration_date;

    const reminder = await prismaClient.reminder.update({
      where: {
        id,
      },
      data: {
        name: trimmedName,
        date: parsedDate,
        expiration_date: nextExpirationDate,
        description:
          description !== undefined
            ? String(description || "")
            : reminderGet.description,
        has_time: nextHasTime,
        time: nextTime,
        end_time: nextEndTime,
        type: nextType,
        lead_id: nextLeadId,
        order_id: nextOrderId,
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

export { EditReminderService };
