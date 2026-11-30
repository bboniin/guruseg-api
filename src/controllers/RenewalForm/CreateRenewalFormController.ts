import { Request, Response } from "express";
import { CreateRenewalFormService } from "../../services/RenewalForm/CreateRenewalFormService";

class CreateRenewalFormController {
  async handle(req: Request, res: Response) {
    const createRenewalFormService = new CreateRenewalFormService();

    const result = await createRenewalFormService.execute({
      payload: req.body,
      authUserId: req.userId,
    });

    return res.json(result);
  }
}

export { CreateRenewalFormController };
