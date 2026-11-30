import { Request, Response } from "express";
import { UnlinkSggRisksService } from "../../services/Company/UnlinkSggRisksService";

class UnlinkSggRisksController {
  async handle(req: Request, res: Response) {
    const { sector_id } = req.params;

    const unlinkSggRisksService = new UnlinkSggRisksService();

    const result = await unlinkSggRisksService.execute({
      sector_id,
      userId: req.userId,
    });

    return res.json(result);
  }
}

export { UnlinkSggRisksController };
