import prismaClient from "../../prisma";

interface ReactivateContractRequest {
  id: string;
  userId: string;
}

class ReactivateContractService {
  async execute({ id, userId }: ReactivateContractRequest) {
    const admin = await prismaClient.admin.findFirst({
      where: { id: userId },
    });

    const contract = await prismaClient.contract.findFirst({
      where: admin ? { id } : { id, user_id: userId },
    });

    if (!contract) {
      throw new Error("Proposta não encontrada.");
    }

    if (contract.status !== "expirado") {
      throw new Error(
        "Apenas propostas expiradas podem retornar para aguardando.",
      );
    }

    const now = new Date();
    const updated = await prismaClient.contract.update({
      where: { id: contract.id },
      data: {
        status: "aguardando",
        create_at: now,
        update_at: now,
      },
    });

    if (updated.lead_id) {
      await prismaClient.historic
        .create({
          data: {
            lead_id: updated.lead_id,
            name: "Proposta expirada retornada para aguardando",
          },
        })
        .catch(() => {});

      await prismaClient.lead
        .update({
          where: { id: updated.lead_id },
          data: {
            status: "Proposta Enviada",
            update_at: now,
          },
        })
        .catch(() => {});
    }

    return updated;
  }
}

export { ReactivateContractService };
