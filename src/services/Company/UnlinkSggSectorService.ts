import prismaClient from "../../prisma";
import { validateTechnicianOrAdmin } from "./validateTechnicianOrAdmin";

interface UnlinkSggSectorRequest {
  sector_id: string;
  userId: string;
}

class UnlinkSggSectorService {
  async execute({ sector_id, userId }: UnlinkSggSectorRequest) {
    await validateTechnicianOrAdmin(userId);

    const sector = await prismaClient.companySector.findFirst({
      where: { id: sector_id },
    });

    if (!sector) {
      throw new Error("Setor não encontrado");
    }

    return prismaClient.companySector.update({
      where: { id: sector_id },
      data: { sgg_id: null },
    });
  }
}

export { UnlinkSggSectorService };
