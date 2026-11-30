import { Request, Response } from "express";
import { UnlinkSggSectorService } from "../../services/Company/UnlinkSggSectorService";

class UnlinkSggSectorController {
  async handle(req: Request, res: Response) {
    const { sector_id } = req.params;

    const unlinkSggSectorService = new UnlinkSggSectorService();

    const result = await unlinkSggSectorService.execute({
      sector_id,
      userId: req.userId,
    });

    return res.json(result);
  }
}

export { UnlinkSggSectorController };
