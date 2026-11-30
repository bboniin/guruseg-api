import prismaClient from "../../prisma";
import { validateTechnicianOrAdmin } from "./validateTechnicianOrAdmin";

interface UnlinkSggRisksRequest {
  sector_id: string;
  userId: string;
}

class UnlinkSggRisksService {
  async execute({ sector_id, userId }: UnlinkSggRisksRequest) {
    await validateTechnicianOrAdmin(userId);

    const sector = await prismaClient.companySector.findFirst({
      where: { id: sector_id },
    });

    if (!sector) {
      throw new Error("Setor não encontrado");
    }

    return prismaClient.companySector.update({
      where: { id: sector_id },
      data: { sgg_risks_id: null },
    });
  }
}

export { UnlinkSggRisksService };
