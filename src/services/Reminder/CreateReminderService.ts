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
    const parsedDate = parseDateOrNull(date);

    if (!trimmedName || !parsedDate) {
      throw new Error("Preencha nome e data do lembrete para salvar");
    }

    const normalizedType = normalizeReminderType(type);
    const hasTime = parseBoolean(has_time);
    const normalizedTime = hasTime ? normalizeTimeString(time) : null;
    const normalizedEndTime = hasTime ? normalizeTimeString(end_time) : null;

    if (hasTime && !normalizedTime) {
      throw new Error("Informe um horário válido no formato HH:mm");
    }

    const actor = await resolveReminderActor(userId, isSubUser, subUserId);

    const parsedOrderId =
      order_id !== undefined && order_id !== null && order_id !== ""
        ? Number(order_id)
        : null;

    let ownerUserId = actor.isAdmin ? String(target_user_id || "").trim() : userId;

    if (actor.isAdmin && !ownerUserId && normalizedType === "lead" && lead_id) {
      const leadOwner = await prismaClient.lead.findUnique({
        where: { id: lead_id },
        select: { user_id: true },
      });
      if (leadOwner?.user_id) {
        ownerUserId = leadOwner.user_id;
      }
    }

    if (
      actor.isAdmin &&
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

    if (actor.isAdmin) {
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

    const parsedExpirationDate = parseDateOrNull(expiration_date);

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
        created_by_id: actor.actorId || null,
        created_by_name: actor.actorName,
        created_by_role: actor.actorRole,
        confirm: false,
      },
      include: REMINDER_INCLUDE,
    });

    return reminder;
  }
}

export { CreateReminderService };
