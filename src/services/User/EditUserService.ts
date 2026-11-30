import { hash } from "bcryptjs";
import prismaClient from "../../prisma";
import S3Storage from "../../utils/S3Storage";

interface UserRequest {
  name?: string;
  email?: string;
  phone_number?: string;
  city?: string;
  state?: string;
  password?: string;
  photo?: string;
  userId: string;
}

class EditUserService {
  async execute({
    name,
    email,
    phone_number,
    city,
    state,
    password,
    photo,
    userId,
  }: UserRequest) {
    const existing = await prismaClient.user.findUnique({
      where: { id: userId },
    });

    if (!existing) {
      throw new Error("Usuário não encontrado");
    }

    const normalizedEmail =
      email !== undefined ? String(email).trim().toLowerCase() : existing.email;

    if (normalizedEmail && normalizedEmail !== existing.email) {
      const emailInUse = await prismaClient.user.findFirst({
        where: {
          email: normalizedEmail,
          id: { not: userId },
        },
      });
      if (emailInUse) {
        throw new Error("Email já está sendo utilizado");
      }
    }

    const data: any = {
      name: name !== undefined && String(name).trim() ? String(name).trim() : existing.name,
      email: normalizedEmail || existing.email,
      phone_number:
        phone_number !== undefined ? String(phone_number) : existing.phone_number,
    };

    if (city !== undefined) {
      data.city = String(city);
    }
    if (state !== undefined) {
      data.state = String(state);
    }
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

    const updated = await prismaClient.user.update({
      where: { id: userId },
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

export { EditUserService };
