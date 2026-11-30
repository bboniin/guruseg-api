import { hash } from "bcryptjs";
import prismaClient from "../../prisma";
import S3Storage from "../../utils/S3Storage";

interface CollaboratorRequest {
  name?: string;
  email?: string;
  phone_number?: string;
  password?: string;
  photo?: string;
  collaboratorId: string;
}

class EditCollaboratorService {
  async execute({
    name,
    email,
    phone_number,
    password,
    photo,
    collaboratorId,
  }: CollaboratorRequest) {
    const existing = await prismaClient.collaborator.findUnique({
      where: { id: collaboratorId },
    });

    if (!existing) {
      throw new Error("Técnico não encontrado");
    }

    const normalizedEmail =
      email !== undefined ? String(email).trim().toLowerCase() : existing.email;

    if (normalizedEmail && normalizedEmail !== existing.email) {
      const collaboratorExist = await prismaClient.collaborator.findFirst({
        where: {
          email: normalizedEmail,
          id: { not: collaboratorId },
        },
      });

      if (collaboratorExist) {
        throw new Error("Email já está sendo utilizado");
      }
    }

    const data: any = {
      name: name !== undefined && String(name).trim() ? String(name).trim() : existing.name,
      email: normalizedEmail || existing.email,
      phone_number:
        phone_number !== undefined ? String(phone_number) : existing.phone_number,
    };

    if (password && String(password).trim()) {
      data.password = await hash(String(password), 8);
    }

    const s3Storage = new S3Storage();

    if (photo) {
      if (existing.photo) {
        await s3Storage.deleteFile(existing.photo).catch(() => {});
      }
      data.photo = await s3Storage.saveFile(photo);
    }

    const updated = await prismaClient.collaborator.update({
      where: { id: collaboratorId },
      data,
    });

    const result: any = { ...updated };
    delete result.password;
    result.photo_url = updated.photo
      ? await s3Storage.getTemporaryUrl(updated.photo, 245)
      : "";

    return result;
  }
}

export { EditCollaboratorService };
