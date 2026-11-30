import prismaClient from "../../prisma";
import S3Storage from "../../utils/S3Storage";

interface UserRequest {
  userId: string;
  isSubUser?: boolean;
  subUserId?: string;
}

class GetUserService {
  async execute({ userId, isSubUser, subUserId }: UserRequest) {
    const s3Storage = new S3Storage();

    if (isSubUser && subUserId) {
      const subUser = await prismaClient.subUser.findFirst({
        where: {
          id: subUserId,
          visible: true,
        },
        include: {
          masterUser: true,
        },
      });

      if (!subUser || !subUser.active || !subUser.masterUser?.visible) {
        throw new Error("Usuário não encontrado ou inativo");
      }

      const master = subUser.masterUser;
      const photo_url = subUser.photo
        ? await s3Storage.getTemporaryUrl(subUser.photo, 245)
        : "";

      return {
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
        costumer_id: master.costumer_id,
        balance: master.balance,
        balance_leads: master.balance_leads,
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
      };
    }

    const user = await prismaClient.user.findFirst({
      where: {
        id: userId,
        visible: true,
      },
    });

    const admin = await prismaClient.admin.findFirst({
      where: {
        id: userId,
      },
    });

    const collaborator = await prismaClient.collaborator.findFirst({
      where: {
        id: userId,
        visible: true,
      },
    });

    const attendant = await prismaClient.attendant.findFirst({
      where: {
        id: userId,
        visible: true,
      },
    });

    const associate = await prismaClient.associate.findFirst({
      where: {
        id: userId,
        visible: true,
      },
    });

    if (!user && !collaborator && !admin && !attendant && !associate) {
      throw new Error("Usuário não encontrado");
    }

    if (user) {
      const photo_url = user.photo
        ? await s3Storage.getTemporaryUrl(user.photo, 245)
        : "";

      return {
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
        costumer_id: user.costumer_id,
        category: user.category,
        phone_number: user.phone_number,
        balance: user.balance,
        balance_leads: user.balance_leads,
      };
    }
    if (collaborator) {
      const photo_url = collaborator.photo
        ? await s3Storage.getTemporaryUrl(collaborator.photo, 245)
        : "";

      return {
        id: collaborator.id,
        name: collaborator.name,
        email: collaborator.email,
        type: collaborator.type,
        photo: collaborator.photo,
        photo_url: photo_url,
        phone_number: collaborator.phone_number,
      };
    }
    if (admin) {
      const photo_url = admin.photo
        ? await s3Storage.getTemporaryUrl(admin.photo, 245)
        : "";

      return {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        photo: admin.photo,
        photo_url: photo_url,
        access_granted: admin.access_granted,
        type: admin.type,
      };
    }
    if (attendant) {
      const photo_url = attendant.photo
        ? await s3Storage.getTemporaryUrl(attendant.photo, 245)
        : "";
      return {
        id: attendant.id,
        email: attendant.email,
        name: attendant.name,
        photo: attendant.photo,
        enabled: attendant.enabled,
        photo_url: photo_url,
        type: attendant.type,
      };
    }
    if (associate) {
      const photo_url = associate.photo
        ? await s3Storage.getTemporaryUrl(associate.photo, 245)
        : "";
      return {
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
      };
    }
  }
}

export { GetUserService };
