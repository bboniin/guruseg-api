import prismaClient from "../../prisma";
import S3Storage from "../../utils/S3Storage";

interface DeleteSubUserRequest {
  id: string;
  masterUserId: string;
  isAdmin: boolean;
}

class DeleteSubUserService {
  async execute({ id, masterUserId, isAdmin }: DeleteSubUserRequest) {
    const existing = await prismaClient.subUser.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new Error("Usuário não encontrado.");
    }

    if (!isAdmin && existing.master_user_id !== masterUserId) {
      throw new Error("Você não tem permissão para excluir este usuário.");
    }

    if (existing.photo) {
      const s3Storage = new S3Storage();
      await s3Storage.deleteFile(existing.photo).catch(() => {});
    }

    await prismaClient.subUser.delete({
      where: { id },
    });

    return { message: "Usuário excluído com sucesso." };
  }
}

export { DeleteSubUserService };
