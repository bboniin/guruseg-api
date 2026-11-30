import { Request, Response } from "express";
import { EditCompanySectorService } from "../../services/Company/EditCompanySectorService";

class EditCompanySectorController {
  async handle(req: Request, res: Response) {
    const { sector_id } = req.params;
    const { name, description } = req.body;

    const editCompanySectorService = new EditCompanySectorService();

    const sector = await editCompanySectorService.execute({
      sector_id,
      name,
      description,
      userId: req.userId,
    });

    return res.json(sector);
  }
}

export { EditCompanySectorController };
