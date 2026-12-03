import { hash } from "bcryptjs";
import prismaClient from "../../prisma";
import S3Storage from "../../utils/S3Storage";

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

    const [user, subUser, admin, collaborator, attendant, associate] =
      await Promise.all([
        prismaClient.user.findFirst({ where: { email } }),
        prismaClient.subUser.findFirst({ where: { email } }),
        prismaClient.admin.findFirst({ where: { email } }),
        prismaClient.collaborator.findFirst({ where: { email } }),
        prismaClient.attendant.findFirst({ where: { email } }),
        prismaClient.associate.findFirst({ where: { email } }),
      ]);

    if (user || subUser || admin || collaborator || attendant || associate) {
      throw new Error("Email já está sendo utilizado por outro usuário.");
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

    const s3Storage = new S3Storage();
    let photo = "";
    if (photoFilename) {
      photo = await s3Storage.saveFile(photoFilename);
    }

    const passwordHash = await hash(password, 8);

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
        view_orders_enabled: toBool(body?.view_orders_enabled, false),
        create_order_enabled: toBool(body?.create_order_enabled, false),
        financial_enabled: toBool(body?.financial_enabled, false),
        leads_enabled: toBool(body?.leads_enabled, false),
        crm_enabled: toBool(body?.crm_enabled, false),
        contracts_enabled: toBool(body?.contracts_enabled, false),
        marketing_enabled: toBool(body?.marketing_enabled, false),
        enterprises_enabled: toBool(body?.enterprises_enabled, false),
        esocial_enabled: toBool(body?.esocial_enabled, false),
        diagnostics_enabled: toBool(body?.diagnostics_enabled, false),
        forms_enabled: toBool(body?.forms_enabled, false),
        reminders_enabled: toBool(body?.reminders_enabled, false),
        tickets_enabled: toBool(body?.tickets_enabled, false),
        courses_enabled: toBool(body?.courses_enabled, false),
        credentials_enabled: toBool(body?.credentials_enabled, false),
      },
    });

    if (isAdmin && currentCount + 1 > maxAllowed) {
      await prismaClient.user.update({
        where: { id: masterUserId },
        data: { max_sub_users: currentCount + 1 },
      });
    }

    const response: any = { ...created };
    delete response.password;
    response.photo_url = created.photo
      ? await s3Storage.getTemporaryUrl(created.photo, 245)
      : "";

    return response;
  }
}

export { CreateSubUserService };
