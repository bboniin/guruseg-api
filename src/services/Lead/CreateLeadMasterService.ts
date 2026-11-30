import prismaClient from "../../prisma";

interface LeadRequest {
  name: string;
  email: string;
  price: number;
  value: number;
  phone_number: string;
  observation: string;
  employees: string;
  cnpj: string;
  necessity: string;
  location: string;
  associate_id?: string | null;
}

class CreateLeadMasterService {
  async execute({
    name,
    observation,
    email,
    location,
    cnpj,
    necessity,
    phone_number,
    price,
    employees,
    value,
    associate_id,
  }: LeadRequest) {
    if (!name) {
      throw new Error("Nome é obrigatório");
    }

    if (email) {
      const leadMaster = await prismaClient.leadMaster.findFirst({
        where: {
          email: email,
        },
      });

      if (leadMaster) {
        throw new Error("Email já está em uso");
      }
    }

    const normalizedAssociateId = associate_id
      ? String(associate_id).trim() || null
      : null;

    let user_id = "";
    let linkedUserName = "";

    if (normalizedAssociateId) {
      const associate = await prismaClient.associate.findUnique({
        where: {
          id: normalizedAssociateId,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      if (associate?.user_id) {
        user_id = associate.user_id;
        linkedUserName = associate.user?.name || "";
      }
    }

    const lead = await prismaClient.leadMaster.create({
      data: {
        name: name,
        email: email || null,
        phone_number: phone_number || null,
        observation: observation || null,
        employees: employees || null,
        necessity: necessity || null,
        cnpj: cnpj || null,
        value: value || 0,
        price: price || 0,
        location: location || null,
        tag: normalizedAssociateId ? "Associado" : "Cadastrado",
        associate_id: normalizedAssociateId,
      },
    });

    if (user_id) {
      await prismaClient.lead.create({
        data: {
          name: name,
          email: email || null,
          phone_number: phone_number || null,
          observation: observation || null,
          employees: employees || null,
          necessity: necessity || null,
          cnpj: cnpj || null,
          value: value || 0,
          price: price || 0,
          location: location || null,
          tag: normalizedAssociateId ? "Associado" : "Cadastrado",
          lead_id: lead.id,
          user_id: user_id,
        },
      });
    }

    return {
      ...lead,
      linked_user_id: user_id || null,
      linked_user_name: linkedUserName || null,
    };
  }
}

export { CreateLeadMasterService };
