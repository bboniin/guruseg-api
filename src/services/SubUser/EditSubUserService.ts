import { hash } from "bcryptjs";
import prismaClient from "../../prisma";
import S3Storage from "../../utils/S3Storage";
import {
  PERMISSION_KEYS,
  toBool,
  attachPhotoUrl,
  assertEmailAvailable,
} from "./subUserHelpers";

interface EditSubUserRequest {
  id: string;
  masterUserId: string;
  isAdmin: boolean;
  body: any;
  photoFilename?: string;
}

class EditSubUserService {
  async execute({
    id,
    masterUserId,
    isAdmin,
    body,
    photoFilename,
  }: EditSubUserRequest) {
    const existing = await prismaClient.subUser.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new Error("Usuário não encontrado.");
    }

    if (!isAdmin && existing.master_user_id !== masterUserId) {
      throw new Error("Você não tem permissão para editar este usuário.");
    }

    const name =
      body?.name !== undefined ? String(body.name).trim() : existing.name;
    const email =
      body?.email !== undefined
        ? String(body.email).trim().toLowerCase().replace(/ /g, "")
        : existing.email;
    const phone_number =
      body?.phone_number !== undefined
        ? String(body.phone_number).trim()
        : existing.phone_number;

    if (!name || !email) {
      throw new Error("Preencha nome e e-mail obrigatórios.");
    }

    if (email !== existing.email) {
      await assertEmailAvailable(email, existing.id);
    }

    const data: any = {
      name,
      email,
      phone_number,
      active:
        body?.active !== undefined
          ? toBool(body.active, true)
          : existing.active,
    };

    for (const key of PERMISSION_KEYS) {
      if (body?.[key] !== undefined) {
        data[key] = toBool(body[key], false);
      }
    }

    if (body?.password && String(body.password).trim()) {
      data.password = await hash(String(body.password), 8);
    }

    const s3Storage = new S3Storage();
    if (photoFilename) {
      if (existing.photo) {
        await s3Storage.deleteFile(existing.photo).catch(() => {});
      }
      data.photo = await s3Storage.saveFile(photoFilename);
    }

    const updated = await prismaClient.subUser.update({
      where: { id },
      data,
    });

    return attachPhotoUrl(updated, s3Storage);
  }
}

export { EditSubUserService };
