import { Request, Response } from "express";
import { CreateCompanySectorService } from "../../services/Company/CreateCompanySectorService";

class CreateCompanySectorController {
  async handle(req: Request, res: Response) {
    const { company_id } = req.params;
    const { name, description } = req.body;

    const createCompanySectorService = new CreateCompanySectorService();

    const sector = await createCompanySectorService.execute({
      company_id,
      name,
      description,
      userId: req.userId,
    });

    return res.json(sector);
  }
}

export { CreateCompanySectorController };
