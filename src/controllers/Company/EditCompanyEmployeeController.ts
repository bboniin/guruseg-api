import { Request, Response } from "express";
import { EditCompanyEmployeeService } from "../../services/Company/EditCompanyEmployeeService";

class EditCompanyEmployeeController {
  async handle(req: Request, res: Response) {
    const { employee_id } = req.params;
    const {
      name,
      cbo,
      description,
      epis,
      quantidade_colaboradores_m,
      quantidade_colaboradores_f,
      target_sector_id,
      new_sector,
    } = req.body;

    const editCompanyEmployeeService = new EditCompanyEmployeeService();

    const employee = await editCompanyEmployeeService.execute({
      employee_id,
      name,
      cbo,
      description,
      epis,
      quantidade_colaboradores_m,
      quantidade_colaboradores_f,
      target_sector_id,
      new_sector,
      userId: req.userId,
    });

    return res.json(employee);
  }
}

export { EditCompanyEmployeeController };
