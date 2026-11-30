import prismaClient from "../../prisma";
import { validateTechnicianOrAdmin } from "./validateTechnicianOrAdmin";

interface CreateCompanyRiskRequest {
  sector_id: string;
  name: string;
  type: string;
  description: string;
  fonte_geradora: string;
  perigos: string;
  probabilidade: string;
  efeito: string;
  epcs: string;
  epis: string;
  tipo_exposicao: string;
  tempo_exposicao: string;
  medidas_controle?: string;
  userId: string;
}

class CreateCompanyRiskService {
  async execute({
    sector_id,
    name,
    type,
    description,
    fonte_geradora,
    perigos,
    probabilidade,
    efeito,
    epcs,
    epis,
    tipo_exposicao,
    tempo_exposicao,
    medidas_controle,
    userId,
  }: CreateCompanyRiskRequest) {
    await validateTechnicianOrAdmin(userId);

    if (
      !name ||
      !type ||
      !description ||
      !fonte_geradora ||
      !perigos ||
      !probabilidade ||
      !efeito ||
      !epis ||
      !epcs ||
      !tipo_exposicao ||
      !tempo_exposicao
    ) {
      throw new Error("Preencha todas as informações obrigatórias do risco");
    }

    const sector = await prismaClient.companySector.findFirst({
      where: { id: sector_id },
    });

    if (!sector) {
      throw new Error("Setor não encontrado");
    }

    return prismaClient.companyScratchs.create({
      data: {
        company_sector_id: sector.id,
        name: String(name).trim(),
        type: String(type).trim(),
        description: String(description).trim(),
        fonte_geradora: String(fonte_geradora).trim(),
        perigos: String(perigos).trim(),
        probabilidade: String(probabilidade).trim(),
        efeito: String(efeito).trim(),
        epis: String(epis).trim(),
        epcs: String(epcs).trim(),
        medidas_controle: String(medidas_controle || "").trim(),
        tipo_exposicao: String(tipo_exposicao).trim(),
        tempo_exposicao: String(tempo_exposicao).trim(),
      },
    });
  }
}

export { CreateCompanyRiskService };
