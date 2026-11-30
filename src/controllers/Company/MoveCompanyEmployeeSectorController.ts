import { Request, Response } from "express";
import { MoveCompanyEmployeeSectorService } from "../../services/Company/MoveCompanyEmployeeSectorService";

class MoveCompanyEmployeeSectorController {
  async handle(req: Request, res: Response) {
    const { employee_id } = req.params;
    const { target_sector_id, new_sector } = req.body;

    const moveCompanyEmployeeSectorService =
      new MoveCompanyEmployeeSectorService();

    const result = await moveCompanyEmployeeSectorService.execute({
      employee_id,
      target_sector_id,
      new_sector,
      userId: req.userId,
    });

    return res.json(result);
  }
}

export { MoveCompanyEmployeeSectorController };
