import prismaClient from "../../prisma";
import { validateTechnicianOrAdmin } from "./validateTechnicianOrAdmin";

interface SggEmployeeRequest {
  employee_id: string;
  sgg_id: string;
  userId: string;
}

class SggEmployeeService {
  async execute({ employee_id, sgg_id, userId }: SggEmployeeRequest) {
    await validateTechnicianOrAdmin(userId);

    const trimmedCode = String(sgg_id || "").trim();
    if (!trimmedCode) {
      throw new Error("Código SGG é obrigatório");
    }

    const employee = await prismaClient.companyEmployees.findFirst({
      where: { id: employee_id },
    });

    if (!employee) {
      throw new Error("Função não encontrada");
    }

    return prismaClient.companyEmployees.update({
      where: { id: employee_id },
      data: { sgg_id: trimmedCode },
    });
  }
}

export { SggEmployeeService };
