import prismaClient from "../../prisma";

interface LeadRequest {
  id: string;
  name: string;
  email: string;
  phone_number: string;
  observation: string;
  employees: string;
  cnpj: string;
  necessity: string;
  location: string;
  price: number;
  associate_id?: string | null;
  value: number;
}

class EditLeadMasterService {
  async execute({
    id,
    name,
    value,
    price,
    observation,
    email,
    location,
    cnpj,
    necessity,
    phone_number,
    employees,
    associate_id,
  }: LeadRequest) {
    if (!name) {
      throw new Error("Nome é obrigatório");
    }

    const existingLead = await prismaClient.leadMaster.findUnique({
      where: { id },
      include: { leads: true },
    });

    if (!existingLead) {
      throw new Error("Lead não encontrado");
    }

    if (email) {
      const leadMaster = await prismaClient.leadMaster.findFirst({
        where: {
          email: email,
        },
      });

      if (leadMaster && leadMaster.id !== id) {
        throw new Error("Email já está em uso");
      }
    }

    const hasAssociateField = associate_id !== undefined;
    const normalizedAssociateId = hasAssociateField
      ? associate_id
        ? String(associate_id).trim() || null
        : null
      : existingLead.associate_id;

    let nextTag = existingLead.tag;
    if (hasAssociateField) {
      if (normalizedAssociateId && (!existingLead.tag || existingLead.tag === "Cadastrado")) {
        nextTag = "Associado";
      } else if (!normalizedAssociateId && existingLead.tag === "Associado") {
        nextTag = "Cadastrado";
      }
    }

    const lead = await prismaClient.leadMaster.update({
      where: {
        id: id,
      },
      data: {
        name: name,
        email: email || null,
        phone_number: phone_number || null,
        observation: observation || null,
        employees: employees || null,
        necessity: necessity || null,
        cnpj: cnpj || null,
        location: location || null,
        price: price || 0,
        associate_id: normalizedAssociateId,
        tag: nextTag,
        value: value || 0,
        update_at: new Date(),
      },
    });

    let linkedUserId: string | null = null;
    let linkedUserName: string | null = null;

    if (normalizedAssociateId && existingLead.leads.length === 0) {
      const associate = await prismaClient.associate.findUnique({
        where: { id: normalizedAssociateId },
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
        linkedUserId = associate.user_id;
        linkedUserName = associate.user?.name || null;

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
            tag: nextTag || "Associado",
            lead_id: lead.id,
            user_id: associate.user_id,
          },
        });
      }
    }

    return {
      ...lead,
      linked_user_id: linkedUserId,
      linked_user_name: linkedUserName,
    };
  }
}

export { EditLeadMasterService };
