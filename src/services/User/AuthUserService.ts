import prismaClient from "../../prisma";
import { compare } from "bcryptjs";
import { sign } from "jsonwebtoken";
import authConfig from "./../../utils/auth";
import S3Storage from "../../utils/S3Storage";

interface AuthRequest {
  email: string;
  password: string;
}

class AuthUserService {
  async execute({ email, password }: AuthRequest) {
    const user = await prismaClient.user.findFirst({
      where: {
        email: email,
        visible: true,
      },
    });

    const admin = await prismaClient.admin.findFirst({
      where: {
        email: email,
      },
    });

    const collaborator = await prismaClient.collaborator.findFirst({
      where: {
        email: email,
        visible: true,
      },
    });

    const attendant = await prismaClient.attendant.findFirst({
      where: {
        email: email,
        visible: true,
      },
    });

    const associate = await prismaClient.associate.findFirst({
      where: {
        email: email,
        visible: true,
      },
    });

    const subUser = await prismaClient.subUser.findFirst({
      where: {
        email: email,
        visible: true,
      },
      include: {
        masterUser: true,
      },
    });

    if (
      !user &&
      !collaborator &&
      !admin &&
      !attendant &&
      !associate &&
      !subUser
    ) {
      throw new Error("Email e Senha não correspondem ou não existe.");
    }

    const s3Storage = new S3Storage();

    if (user) {
      const passwordMatch = await compare(password, user.password);

      const token = sign(
        {
          name: user.name,
          email: user.email,
        },
        authConfig.jwt.secret,
        {
          subject: user.id,
          expiresIn: "365d",
        },
      );

      if (!passwordMatch) {
        throw new Error("Email e Senha não correspondem ou não existe.");
      }

      const photo_url = user.photo
        ? await s3Storage.getTemporaryUrl(user.photo, 245)
        : "";

      return {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          type: user.type,
          photo: user.photo,
          photo_url: photo_url,
          courses_enabled: user.courses_enabled,
          leads_enabled: user.leads_enabled,
          marketing_enabled: user.marketing_enabled,
          credentials_enabled: user.credentials_enabled,
          sst_prospect_enabled: user.sst_prospect_enabled,
          sst_prospect: user.sst_prospect_enabled,
          max_sub_users: user.max_sub_users,
          is_sub_user: false,
          phone_number: user.phone_number,
          category: user.category,
        },
        token,
      };
    }
    if (subUser) {
      if (!subUser.active) {
        throw new Error(
          "Este usuário está inativo. Entre em contato com o responsável da conta.",
        );
      }

      if (!subUser.masterUser || !subUser.masterUser.visible) {
        throw new Error("Conta Matriz vinculada não está ativa.");
      }

      const passwordMatch = await compare(password, subUser.password);
      if (!passwordMatch) {
        throw new Error("Email e Senha não correspondem ou não existe.");
      }

      const master = subUser.masterUser;
      const token = sign(
        {
          name: subUser.name,
          email: subUser.email,
          isSubUser: true,
          subUserId: subUser.id,
          masterUserId: master.id,
        },
        authConfig.jwt.secret,
        {
          subject: master.id,
          expiresIn: "365d",
        },
      );

      const photo_url = subUser.photo
        ? await s3Storage.getTemporaryUrl(subUser.photo, 245)
        : "";

      return {
        user: {
          id: subUser.id,
          sub_user_id: subUser.id,
          master_user_id: master.id,
          master_user_name: master.name,
          is_sub_user: true,
          name: subUser.name,
          email: subUser.email,
          type: "cliente",
          photo: subUser.photo,
          photo_url: photo_url,
          phone_number: subUser.phone_number,
          category: master.category,
          active: subUser.active,
          sst_prospect_enabled: master.sst_prospect_enabled,
          sst_prospect: master.sst_prospect_enabled,
          view_orders_enabled: subUser.view_orders_enabled,
          create_order_enabled: subUser.create_order_enabled,
          financial_enabled: subUser.financial_enabled,
          leads_enabled: Boolean(master.leads_enabled && subUser.leads_enabled),
          crm_enabled: Boolean(master.leads_enabled && subUser.crm_enabled),
          contracts_enabled: Boolean(
            master.leads_enabled && subUser.contracts_enabled,
          ),
          marketing_enabled: Boolean(
            master.marketing_enabled && subUser.marketing_enabled,
          ),
          enterprises_enabled: subUser.enterprises_enabled,
          esocial_enabled: subUser.esocial_enabled,
          diagnostics_enabled: subUser.diagnostics_enabled,
          forms_enabled: subUser.forms_enabled,
          reminders_enabled: subUser.reminders_enabled,
          tickets_enabled: subUser.tickets_enabled,
          courses_enabled: Boolean(
            master.courses_enabled && subUser.courses_enabled,
          ),
          credentials_enabled: Boolean(
            master.credentials_enabled && subUser.credentials_enabled,
          ),
        },
        token,
      };
    }
    if (collaborator) {
      const passwordMatch = await compare(password, collaborator.password);

      const token = sign(
        {
          name: collaborator.name,
          email: collaborator.email,
        },
        authConfig.jwt.secret,
        {
          subject: collaborator.id,
          expiresIn: "365d",
        },
      );

      if (!passwordMatch) {
        throw new Error("Email e Senha não correspondem ou não existe.");
      }

      const photo_url = collaborator.photo
        ? await s3Storage.getTemporaryUrl(collaborator.photo, 245)
        : "";

      return {
        user: {
          id: collaborator.id,
          name: collaborator.name,
          email: collaborator.email,
          type: collaborator.type,
          photo: collaborator.photo,
          photo_url: photo_url,
          phone_number: collaborator.phone_number,
        },
        token,
      };
    }
    if (admin) {
      const passwordMatch = await compare(password, admin.password);

      const token = sign(
        {
          email: admin.email,
        },
        authConfig.jwt.secret,
        {
          subject: admin.id,
          expiresIn: "365d",
        },
      );

      if (!passwordMatch) {
        throw new Error("Email e Senha não correspondem ou não existe.");
      }
      const photo_url = admin.photo
        ? await s3Storage.getTemporaryUrl(admin.photo, 245)
        : "";

      return {
        user: {
          id: admin.id,
          email: admin.email,
          name: admin.name,
          photo: admin.photo,
          photo_url: photo_url,
          access_granted: admin.access_granted,
          type: admin.type,
        },
        token,
      };
    }
    if (attendant) {
      const passwordMatch = await compare(password, attendant.password);

      const token = sign(
        {
          email: attendant.email,
        },
        authConfig.jwt.secret,
        {
          subject: attendant.id,
          expiresIn: "365d",
        },
      );

      if (!passwordMatch) {
        throw new Error("Email e Senha não correspondem ou não existe.");
      }

      const photo_url = attendant.photo
        ? await s3Storage.getTemporaryUrl(attendant.photo, 245)
        : "";

      return {
        user: {
          id: attendant.id,
          email: attendant.email,
          name: attendant.name,
          photo: attendant.photo,
          enabled: attendant.enabled,
          photo_url: photo_url,
          type: attendant.type,
        },
        token,
      };
    }
    if (associate) {
      const passwordMatch = await compare(password, associate.password);

      const token = sign(
        {
          email: associate.email,
        },
        authConfig.jwt.secret,
        {
          subject: associate.id,
          expiresIn: "365d",
        },
      );

      if (!passwordMatch) {
        throw new Error("Email e Senha não correspondem ou não existe.");
      }

      const photo_url = associate.photo
        ? await s3Storage.getTemporaryUrl(associate.photo, 245)
        : "";

      return {
        user: {
          id: associate.id,
          email: associate.email,
          name: associate.name,
          photo: associate.photo,
          phone_number: associate.phone_number,
          comission: associate.comission,
          state: associate.state,
          city: associate.city,
          photo_url: photo_url,
          type: associate.type,
          cpf: associate.cpf,
          terms_accepted: associate.terms_accepted,
          type_pix: associate.type_pix,
          key_pix: associate.key_pix,
        },
        token,
      };
    }
  }
}

export { AuthUserService };
