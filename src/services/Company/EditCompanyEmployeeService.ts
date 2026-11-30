import prismaClient from "../../prisma";
import { validateTechnicianOrAdmin } from "./validateTechnicianOrAdmin";

interface NewSectorInput {
  name: string;
  description?: string;
}

interface EditCompanyEmployeeRequest {
  employee_id: string;
  name: string;
  cbo?: string;
  description?: string;
  epis?: string;
  quantidade_colaboradores_m?: number;
  quantidade_colaboradores_f?: number;
  target_sector_id?: string;
  new_sector?: NewSectorInput;
  userId: string;
}

class EditCompanyEmployeeService {
  async execute({
    employee_id,
    name,
    cbo,
    description,
    epis,
    quantidade_colaboradores_m,
    quantidade_colaboradores_f,
    target_sector_id,
    new_sector,
    userId,
  }: EditCompanyEmployeeRequest) {
    await validateTechnicianOrAdmin(userId);

    const trimmedName = String(name || "").trim();
    if (!trimmedName) {
      throw new Error("Informe o nome da função");
    }

    const employee = await prismaClient.companyEmployees.findFirst({
      where: { id: employee_id },
      include: { company_sector: true },
    });

    if (!employee) {
      throw new Error("Função não encontrada");
    }

    let destinationSectorId = employee.company_sector_id;

    if (new_sector && String(new_sector.name || "").trim()) {
      const companyId = employee.company_sector?.company_id;
      if (!companyId) {
        throw new Error("Empresa da função não encontrada");
      }

      const createdSector = await prismaClient.companySector.create({
        data: {
          company_id: companyId,
          name: String(new_sector.name).trim(),
          description: String(new_sector.description || "").trim(),
        },
      });
      destinationSectorId = createdSector.id;
    } else if (
      target_sector_id &&
      target_sector_id !== employee.company_sector_id
    ) {
      const targetSector = await prismaClient.companySector.findFirst({
        where: {
          id: target_sector_id,
          company_id: employee.company_sector?.company_id,
        },
      });
      if (!targetSector) {
        throw new Error("Setor de destino não encontrado nesta empresa");
      }
      destinationSectorId = targetSector.id;
    }

    const qtdM = Math.max(
      0,
      parseInt(String(quantidade_colaboradores_m ?? 0), 10) || 0,
    );
    const qtdF = Math.max(
      0,
      parseInt(String(quantidade_colaboradores_f ?? 0), 10) || 0,
    );

    return prismaClient.companyEmployees.update({
      where: { id: employee_id },
      data: {
        company_sector_id: destinationSectorId,
        name: trimmedName,
        cbo: String(cbo || "").trim(),
        description: String(description || "").trim(),
        epis: String(epis || "").trim(),
        quantidade_colaboradores_m: qtdM,
        quantidade_colaboradores_f: qtdF,
        quantidade_colaboradores: qtdM + qtdF,
      },
    });
  }
}

export { EditCompanyEmployeeService };
