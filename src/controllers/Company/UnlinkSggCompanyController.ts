import { Request, Response } from "express";
import { UnlinkSggCompanyService } from "../../services/Company/UnlinkSggCompanyService";

class UnlinkSggCompanyController {
  async handle(req: Request, res: Response) {
    const { company_id } = req.params;

    const unlinkSggCompanyService = new UnlinkSggCompanyService();

    const result = await unlinkSggCompanyService.execute({
      company_id,
      userId: req.userId,
    });

    return res.json(result);
  }
}

export { UnlinkSggCompanyController };
