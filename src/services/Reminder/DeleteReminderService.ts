import prismaClient from "../../prisma";

interface ReminderRequest {
  id: string;
  userId: string;
  isSubUser?: boolean;
  subUserId?: string;
}

class DeleteReminderService {
  async execute({ id, userId, isSubUser }: ReminderRequest) {
    let isAdmin = false;
    if (!isSubUser && userId) {
      const admin = await prismaClient.admin.findUnique({
        where: { id: userId },
        select: { id: true },
      });
      isAdmin = Boolean(admin);
    }

    const reminder = await prismaClient.reminder.findFirst({
      where: isAdmin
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
