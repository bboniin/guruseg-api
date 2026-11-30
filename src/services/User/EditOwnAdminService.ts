import { hash } from "bcryptjs";
import prismaClient from "../../prisma";
import S3Storage from "../../utils/S3Storage";

interface EditOwnAdminRequest {
  adminId: string;
  name?: string;
  email?: string;
  password?: string;
  photo?: string;
}

class EditOwnAdminService {
  async execute({
    adminId,
    name,
    email,
    password,
    photo = "",
  }: EditOwnAdminRequest) {
    const existing = await prismaClient.admin.findUnique({
      where: { id: adminId },
    });

    if (!existing) {
      throw new Error("Administrador não encontrado");
    }

    const normalizedEmail =
      email !== undefined ? String(email).trim().toLowerCase() : existing.email;

    if (normalizedEmail && normalizedEmail !== existing.email) {
      const emailInUse = await prismaClient.admin.findFirst({
        where: { email: normalizedEmail, id: { not: adminId } },
      });
      if (emailInUse) {
        throw new Error("Email já está sendo utilizado");
      }
    }

    const data: any = {
      name:
        name !== undefined && String(name).trim()
          ? String(name).trim()
          : existing.name,
      email: normalizedEmail || existing.email,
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

    const updated = await prismaClient.admin.update({
      where: { id: adminId },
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

export { EditOwnAdminService };
