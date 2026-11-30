import { Request, Response } from "express";
import { SggEmployeeService } from "../../services/Company/SggEmployeeService";

class SggEmployeeController {
  async handle(req: Request, res: Response) {
    const { employee_id } = req.params;
    const { sgg_id } = req.body;

    const sggEmployeeService = new SggEmployeeService();

    const result = await sggEmployeeService.execute({
      employee_id,
      sgg_id,
      userId: req.userId,
    });

    return res.json(result);
  }
}

export { SggEmployeeController };
