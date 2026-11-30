import { Request, Response } from "express";
import { ReactivateContractService } from "../../services/Contract/ReactivateContractService";

class ReactivateContractController {
  async handle(req: Request, res: Response) {
    const { id } = req.params;
    const userId = req.userId;

    const service = new ReactivateContractService();
    const result = await service.execute({ id, userId });

    return res.json(result);
  }
}

export { ReactivateContractController };
