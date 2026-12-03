import { hash } from "bcryptjs";
import prismaClient from "../../prisma";
import S3Storage from "../../utils/S3Storage";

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
      const [user, subUser, admin, collaborator, attendant, associate] =
        await Promise.all([
          prismaClient.user.findFirst({ where: { email } }),
          prismaClient.subUser.findFirst({ where: { email } }),
          prismaClient.admin.findFirst({ where: { email } }),
          prismaClient.collaborator.findFirst({ where: { email } }),
          prismaClient.attendant.findFirst({ where: { email } }),
          prismaClient.associate.findFirst({ where: { email } }),
        ]);

      if (
        user ||
        admin ||
        collaborator ||
        attendant ||
        associate ||
        (subUser && subUser.id !== existing.id)
      ) {
        throw new Error("Email já está sendo utilizado por outro usuário.");
      }
    }

    const toBool = (value: any, defaultVal = false): boolean => {
      if (value === undefined || value === null) return defaultVal;
      if (typeof value === "boolean") return value;
      if (typeof value === "number") return value === 1;
      if (typeof value === "string") {
        const norm = value.trim().toLowerCase();
        return norm === "true" || norm === "1";
      }
      return defaultVal;
    };

    const permissionKeys = [
      "view_orders_enabled",
      "create_order_enabled",
      "financial_enabled",
      "leads_enabled",
      "crm_enabled",
      "contracts_enabled",
      "marketing_enabled",
      "enterprises_enabled",
      "esocial_enabled",
      "diagnostics_enabled",
      "forms_enabled",
      "reminders_enabled",
      "tickets_enabled",
      "courses_enabled",
      "credentials_enabled",
    ];

    const data: any = {
      name,
      email,
      phone_number,
      active:
        body?.active !== undefined
          ? toBool(body.active, true)
          : existing.active,
    };

    for (const key of permissionKeys) {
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

    const response: any = { ...updated };
    delete response.password;
    response.photo_url = updated.photo
      ? await s3Storage.getTemporaryUrl(updated.photo, 245)
      : "";

    return response;
  }
}

export { EditSubUserService };
