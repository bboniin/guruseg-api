import { hash } from "bcryptjs";
import prismaClient from "../../prisma";
import S3Storage from "../../utils/S3Storage";
import {
  toBool,
  extractPermissionsFromBody,
  attachPhotoUrl,
  assertEmailAvailable,
} from "./subUserHelpers";

interface CreateSubUserRequest {
  masterUserId: string;
  isAdmin?: boolean;
  body: any;
  photoFilename?: string;
}

class CreateSubUserService {
  async execute({
    masterUserId,
    isAdmin = false,
    body,
    photoFilename,
  }: CreateSubUserRequest) {
    const master = await prismaClient.user.findUnique({
      where: { id: masterUserId },
    });

    if (!master) {
      throw new Error("Conta Matriz não encontrada.");
    }

    const currentCount = await prismaClient.subUser.count({
      where: { master_user_id: masterUserId, visible: true },
    });

    const maxAllowed = Number(master.max_sub_users || 0);
    if (!isAdmin) {
      if (maxAllowed <= 0) {
        throw new Error(
          "Sua conta ainda não possui limite de usuários liberado. Solicite ao administrador.",
        );
      }

      if (currentCount >= maxAllowed) {
        throw new Error(
          `Limite máximo de ${maxAllowed} usuário(s) atingido. Solicite aumento ao administrador.`,
        );
      }
    }

    const name = String(body?.name || "").trim();
    const email = String(body?.email || "")
      .trim()
      .toLowerCase()
      .replace(/ /g, "");
    const phone_number = String(body?.phone_number || "").trim();
    const password = String(body?.password || "");

    if (!name || !email || !password) {
      throw new Error("Preencha nome, e-mail e senha obrigatórios.");
    }

    await assertEmailAvailable(email);

    const s3Storage = new S3Storage();
    let photo = "";
    if (photoFilename) {
      photo = await s3Storage.saveFile(photoFilename);
    }

    const passwordHash = await hash(password, 8);
    const permissions = extractPermissionsFromBody(body);

    const created = await prismaClient.subUser.create({
      data: {
        master_user_id: masterUserId,
        name,
        email,
        phone_number,
        password: passwordHash,
        photo,
        active: toBool(body?.active, true),
        visible: true,
        ...permissions,
      },
    });

    if (isAdmin && currentCount + 1 > maxAllowed) {
      await prismaClient.user.update({
        where: { id: masterUserId },
        data: { max_sub_users: currentCount + 1 },
      });
    }

    return attachPhotoUrl(created, s3Storage);
  }
}

export { CreateSubUserService };
