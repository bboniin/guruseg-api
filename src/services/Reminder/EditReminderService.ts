import prismaClient from "../../prisma";
import {
  REMINDER_INCLUDE,
  normalizeReminderType,
  normalizeTimeString,
  parseBoolean,
  parseDateOrNull,
  resolveReminderActor,
} from "./reminderHelpers";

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
    subUserId,
  }: ReminderRequest) {
    const actor = await resolveReminderActor(userId, isSubUser, subUserId);

    const reminderGet = await prismaClient.reminder.findFirst({
      where: actor.isAdmin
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
    const parsedDate = parseDateOrNull(date);

    if (!trimmedName || !parsedDate) {
      throw new Error("Preencha nome e data do lembrete para salvar");
    }

    const nextHasTime =
      has_time !== undefined
        ? parseBoolean(has_time)
        : Boolean(reminderGet.has_time);

    const nextTime = nextHasTime
      ? normalizeTimeString(time !== undefined ? time : reminderGet.time)
      : null;

    const nextEndTime = nextHasTime
      ? normalizeTimeString(
          end_time !== undefined ? end_time : reminderGet.end_time,
        )
      : null;

    if (nextHasTime && !nextTime) {
      throw new Error("Informe um horário válido no formato HH:mm");
    }

    const nextType = type
      ? normalizeReminderType(type)
      : reminderGet.type || "task";

    let nextLeadId = reminderGet.lead_id;
    let nextOrderId = reminderGet.order_id;

    if (nextType === "lead") {
      const targetLeadId = lead_id !== undefined ? lead_id : reminderGet.lead_id;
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
      const rawOrderId = order_id !== undefined ? order_id : reminderGet.order_id;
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
        ? parseDateOrNull(expiration_date)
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
      include: REMINDER_INCLUDE,
    });

    return reminder;
  }
}

export { EditReminderService };
