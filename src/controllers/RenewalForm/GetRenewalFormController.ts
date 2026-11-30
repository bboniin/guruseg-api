import { Request, Response } from "express";
import { GetRenewalFormService } from "../../services/RenewalForm/GetRenewalFormService";

class GetRenewalFormController {
  async handle(req: Request, res: Response) {
    const { id } = req.params;

    const getRenewalFormService = new GetRenewalFormService();

    const result = await getRenewalFormService.execute({ id });

    return res.json(result);
  }
}

export { GetRenewalFormController };
