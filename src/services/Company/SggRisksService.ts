import prismaClient from "../../prisma";
import { validateTechnicianOrAdmin } from "./validateTechnicianOrAdmin";

interface SggRisksRequest {
  sector_id: string;
  sgg_id: string;
  userId: string;
}

class SggRisksService {
  async execute({ sector_id, sgg_id, userId }: SggRisksRequest) {
    await validateTechnicianOrAdmin(userId);

    const trimmedCode = String(sgg_id || "").trim();
    if (!trimmedCode) {
      throw new Error("Código SGG é obrigatório");
    }

    const sector = await prismaClient.companySector.findFirst({
      where: { id: sector_id },
    });

    if (!sector) {
      throw new Error("Setor não encontrado");
    }

    return prismaClient.companySector.update({
      where: { id: sector_id },
      data: { sgg_risks_id: trimmedCode },
    });
  }
}

export { SggRisksService };
