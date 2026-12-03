import prismaClient from "../../prisma";
import {
  REMINDER_INCLUDE,
  normalizeTimeString,
  parseBoolean,
  parseDateOrNull,
  resolveReminderActor,
} from "./reminderHelpers";

interface ReminderRequest {
  repeat?: boolean | string | number;
  date_repeat?: Date | string | null;
  has_time_repeat?: boolean | string | number;
  time_repeat?: string | null;
  end_time_repeat?: string | null;
  date_expiration?: Date | string | null;
  id: string;
  description?: string;
  name?: string;
  userId: string;
  isSubUser?: boolean;
  subUserId?: string;
}

class ConfirmReminderService {
  async execute({
    repeat,
    date_repeat,
    has_time_repeat,
    time_repeat,
    end_time_repeat,
    date_expiration,
    id,
    description,
    name,
    userId,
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

    const shouldRepeat = parseBoolean(repeat);

    if (shouldRepeat) {
      const nextName = String(name || reminderGet.name || "").trim();
      const parsedDateRepeat = parseDateOrNull(date_repeat);
      const parsedExpiration = parseDateOrNull(date_expiration);

      if (!nextName || !parsedDateRepeat) {
        throw new Error("Preencha nome e data do novo lembrete para concluir");
      }

      const nextHasTime =
        has_time_repeat !== undefined
          ? parseBoolean(has_time_repeat)
          : Boolean(reminderGet.has_time);

      const nextTime = nextHasTime
        ? normalizeTimeString(
            time_repeat !== undefined ? time_repeat : reminderGet.time,
          )
        : null;

      const nextEndTime = nextHasTime
        ? normalizeTimeString(
            end_time_repeat !== undefined
              ? end_time_repeat
              : reminderGet.end_time,
          )
        : null;

      if (nextHasTime && !nextTime) {
        throw new Error("Informe um horário válido para a repetição");
      }

      await prismaClient.reminder.create({
        data: {
          name: nextName,
          date: parsedDateRepeat,
          description: String(
            description !== undefined ? description : reminderGet.description || "",
          ),
          lead_id: reminderGet.lead_id,
          type: reminderGet.type,
          order_id: reminderGet.order_id,
          user_id: reminderGet.user_id,
          expiration_date: parsedExpiration,
          has_time: nextHasTime,
          time: nextTime,
          end_time: nextEndTime,
          created_by_id: actor.actorId || null,
          created_by_name: actor.actorName,
          created_by_role: actor.actorRole,
          confirm: false,
        },
      });
    }

    const reminder = await prismaClient.reminder.update({
      where: {
        id,
      },
      data: {
        confirm: true,
        ...(description !== undefined && {
          description: String(description || ""),
        }),
      },
      include: REMINDER_INCLUDE,
    });

    return reminder;
  }
}

export { ConfirmReminderService };
