import { Request, Response } from "express";
import { SggRisksService } from "../../services/Company/SggRisksService";

class SggRisksController {
  async handle(req: Request, res: Response) {
    const { sector_id } = req.params;
    const { sgg_id } = req.body;

    const sggRisksService = new SggRisksService();

    const result = await sggRisksService.execute({
      sector_id,
      sgg_id,
      userId: req.userId,
    });

    return res.json(result);
  }
}

export { SggRisksController };
