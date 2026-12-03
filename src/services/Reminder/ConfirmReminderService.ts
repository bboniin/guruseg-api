import prismaClient from "../../prisma";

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

    const shouldRepeat =
      repeat === true ||
      repeat === 1 ||
      (typeof repeat === "string" &&
        ["true", "1"].includes(repeat.trim().toLowerCase()));

    if (shouldRepeat) {
      const nextName = String(name || reminderGet.name || "").trim();
      const parsedDateRepeat =
        date_repeat && !Number.isNaN(new Date(date_repeat).getTime())
          ? new Date(date_repeat)
          : null;
      const parsedExpiration =
        date_expiration && !Number.isNaN(new Date(date_expiration).getTime())
          ? new Date(date_expiration)
          : null;

      if (!nextName || !parsedDateRepeat) {
        throw new Error("Preencha nome e data do novo lembrete para concluir");
      }

      const nextHasTime =
        has_time_repeat !== undefined
          ? has_time_repeat === true ||
            has_time_repeat === 1 ||
            (typeof has_time_repeat === "string" &&
              ["true", "1"].includes(has_time_repeat.trim().toLowerCase()))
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
        ? normalizeTime(
            time_repeat !== undefined ? time_repeat : reminderGet.time,
          )
        : null;

      const nextEndTime = nextHasTime
        ? normalizeTime(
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
            description !== undefined
              ? description
              : reminderGet.description || "",
          ),
          lead_id: reminderGet.lead_id,
          type: reminderGet.type,
          order_id: reminderGet.order_id,
          user_id: reminderGet.user_id,
          expiration_date: parsedExpiration,
          has_time: nextHasTime,
          time: nextTime,
          end_time: nextEndTime,
          created_by_id: actorId,
          created_by_name: actorName,
          created_by_role: actorRole,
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

export { ConfirmReminderService };
