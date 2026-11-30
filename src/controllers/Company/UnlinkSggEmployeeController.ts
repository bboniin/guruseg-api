import { Request, Response } from "express";
import { UnlinkSggEmployeeService } from "../../services/Company/UnlinkSggEmployeeService";

class UnlinkSggEmployeeController {
  async handle(req: Request, res: Response) {
    const { employee_id } = req.params;

    const unlinkSggEmployeeService = new UnlinkSggEmployeeService();

    const result = await unlinkSggEmployeeService.execute({
      employee_id,
      userId: req.userId,
    });

    return res.json(result);
  }
}

export { UnlinkSggEmployeeController };
