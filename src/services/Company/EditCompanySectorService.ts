import prismaClient from "../../prisma";
import { validateTechnicianOrAdmin } from "./validateTechnicianOrAdmin";

interface EditCompanySectorRequest {
  sector_id: string;
  name: string;
  description?: string;
  userId: string;
}

class EditCompanySectorService {
  async execute({
    sector_id,
    name,
    description,
    userId,
  }: EditCompanySectorRequest) {
    await validateTechnicianOrAdmin(userId);

    const trimmedName = String(name || "").trim();
    if (!trimmedName) {
      throw new Error("Informe o nome do setor");
    }

    const sector = await prismaClient.companySector.findFirst({
      where: { id: sector_id },
    });

    if (!sector) {
      throw new Error("Setor não encontrado");
    }

    return prismaClient.companySector.update({
      where: { id: sector_id },
      data: {
        name: trimmedName,
        description: String(description || "").trim(),
      },
    });
  }
}

export { EditCompanySectorService };
