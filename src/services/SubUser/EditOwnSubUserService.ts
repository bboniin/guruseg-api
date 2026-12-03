import { hash } from "bcryptjs";
import prismaClient from "../../prisma";
import S3Storage from "../../utils/S3Storage";

interface EditOwnSubUserRequest {
  subUserId: string;
  body: any;
  photoFilename?: string;
}

class EditOwnSubUserService {
  async execute({ subUserId, body, photoFilename }: EditOwnSubUserRequest) {
    const existing = await prismaClient.subUser.findUnique({
      where: { id: subUserId },
    });

    if (!existing) {
      throw new Error("Usuário não encontrado.");
    }

    const data: any = {};
    if (body?.name !== undefined && String(body.name).trim()) {
      data.name = String(body.name).trim();
    }
    if (body?.phone_number !== undefined) {
      data.phone_number = String(body.phone_number).trim();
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
      where: { id: subUserId },
      data,
    });

    const response: any = { ...updated };
    delete response.password;
    response.photo_url = updated.photo
      ? await s3Storage.getTemporaryUrl(updated.photo, 245)
      : "";

    return response;
  }
}

export { EditOwnSubUserService };
