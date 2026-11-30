import { Request, Response } from "express";
import { DeleteRenewalFormService } from "../../services/RenewalForm/DeleteRenewalFormService";

class DeleteRenewalFormController {
  async handle(req: Request, res: Response) {
    const { id } = req.params;

    const deleteRenewalFormService = new DeleteRenewalFormService();

    const result = await deleteRenewalFormService.execute({ id });

    return res.json(result);
  }
}

export { DeleteRenewalFormController };
