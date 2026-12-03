import prismaClient from "../../prisma";
import { resolveReminderActor } from "./reminderHelpers";

interface ReminderRequest {
  id: string;
  userId: string;
  isSubUser?: boolean;
  subUserId?: string;
}

class DeleteReminderService {
  async execute({ id, userId, isSubUser, subUserId }: ReminderRequest) {
    const actor = await resolveReminderActor(userId, isSubUser, subUserId);

    const reminder = await prismaClient.reminder.findFirst({
      where: actor.isAdmin
        ? { id }
        : {
            id,
            user_id: userId,
          },
    });

    if (!reminder) {
      throw new Error("Lembrete não encontrado");
    }

    await prismaClient.reminder.delete({
      where: {
        id,
      },
    });

    return { message: "Deletado com sucesso", id };
  }
}

export { DeleteReminderService };
