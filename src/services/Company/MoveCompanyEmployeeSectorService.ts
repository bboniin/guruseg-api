import prismaClient from "../../prisma";
import { validateTechnicianOrAdmin } from "./validateTechnicianOrAdmin";

interface NewSectorInput {
  name: string;
  description?: string;
}

interface MoveCompanyEmployeeSectorRequest {
  employee_id: string;
  target_sector_id?: string;
  new_sector?: NewSectorInput;
  userId: string;
}

class MoveCompanyEmployeeSectorService {
  async execute({
    employee_id,
    target_sector_id,
    new_sector,
    userId,
  }: MoveCompanyEmployeeSectorRequest) {
    await validateTechnicianOrAdmin(userId);

    const employee = await prismaClient.companyEmployees.findFirst({
      where: { id: employee_id },
      include: { company_sector: true },
    });

    if (!employee) {
      throw new Error("Função não encontrada");
    }

    const companyId = employee.company_sector?.company_id;
    if (!companyId) {
      throw new Error("Empresa da função não encontrada");
    }

    let destinationSector: any = null;

    if (new_sector) {
      const trimmedSectorName = String(new_sector.name || "").trim();
      if (!trimmedSectorName) {
        throw new Error("Informe o nome do novo setor");
      }

      destinationSector = await prismaClient.companySector.create({
        data: {
          company_id: companyId,
          name: trimmedSectorName,
          description: String(new_sector.description || "").trim(),
        },
      });
    } else {
      if (!target_sector_id) {
        throw new Error("Selecione um setor de destino");
      }
      if (target_sector_id === employee.company_sector_id) {
        throw new Error("Selecione um setor diferente do atual");
      }

      destinationSector = await prismaClient.companySector.findFirst({
        where: {
          id: target_sector_id,
          company_id: companyId,
        },
      });

      if (!destinationSector) {
        throw new Error("Setor de destino não encontrado nesta empresa");
      }
    }

    const updatedEmployee = await prismaClient.companyEmployees.update({
      where: { id: employee_id },
      data: {
        company_sector_id: destinationSector.id,
      },
    });

    return {
      employee: updatedEmployee,
      sector: destinationSector,
    };
  }
}

export { MoveCompanyEmployeeSectorService };
