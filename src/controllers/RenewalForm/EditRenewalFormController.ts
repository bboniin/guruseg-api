import { Request, Response } from "express";
import { EditRenewalFormService } from "../../services/RenewalForm/EditRenewalFormService";

class EditRenewalFormController {
  async handle(req: Request, res: Response) {
    const { id } = req.params;

    const editRenewalFormService = new EditRenewalFormService();

    const result = await editRenewalFormService.execute({
      id,
      payload: req.body,
    });

    return res.json(result);
  }
}

export { EditRenewalFormController };
