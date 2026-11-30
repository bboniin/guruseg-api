import prismaClient from "../../prisma";
import { validateTechnicianOrAdmin } from "./validateTechnicianOrAdmin";

interface UnlinkSggEmployeeRequest {
  employee_id: string;
  userId: string;
}

class UnlinkSggEmployeeService {
  async execute({ employee_id, userId }: UnlinkSggEmployeeRequest) {
    await validateTechnicianOrAdmin(userId);

    const employee = await prismaClient.companyEmployees.findFirst({
      where: { id: employee_id },
    });

    if (!employee) {
      throw new Error("Função não encontrada");
    }

    return prismaClient.companyEmployees.update({
      where: { id: employee_id },
      data: { sgg_id: null },
    });
  }
}

export { UnlinkSggEmployeeService };
