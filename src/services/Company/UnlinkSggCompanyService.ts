import prismaClient from "../../prisma";
import { validateTechnicianOrAdmin } from "./validateTechnicianOrAdmin";

interface UnlinkSggCompanyRequest {
  company_id: string;
  userId: string;
}

class UnlinkSggCompanyService {
  async execute({ company_id, userId }: UnlinkSggCompanyRequest) {
    await validateTechnicianOrAdmin(userId);

    const company = await prismaClient.company.findFirst({
      where: { id: company_id },
    });

    if (!company) {
      throw new Error("Formulário não encontrado");
    }

    return prismaClient.company.update({
      where: { id: company_id },
      data: { sgg_id: null },
    });
  }
}

export { UnlinkSggCompanyService };
