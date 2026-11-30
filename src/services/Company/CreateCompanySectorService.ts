import prismaClient from "../../prisma";
import { validateTechnicianOrAdmin } from "./validateTechnicianOrAdmin";

interface CreateCompanySectorRequest {
  company_id: string;
  name: string;
  description?: string;
  userId: string;
}

class CreateCompanySectorService {
  async execute({
    company_id,
    name,
    description,
    userId,
  }: CreateCompanySectorRequest) {
    await validateTechnicianOrAdmin(userId);

    const trimmedName = String(name || "").trim();
    if (!trimmedName) {
      throw new Error("Informe o nome do setor");
    }

    const company = await prismaClient.company.findFirst({
      where: { id: company_id },
    });

    if (!company) {
      throw new Error("Formulário de levantamento não encontrado");
    }

    return prismaClient.companySector.create({
      data: {
        company_id: company.id,
        name: trimmedName,
        description: String(description || "").trim(),
      },
    });
  }
}

export { CreateCompanySectorService };
