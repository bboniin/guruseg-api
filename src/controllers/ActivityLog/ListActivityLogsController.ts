import { Request, Response } from "express";
import { ListActivityLogsService } from "../../services/ActivityLog/ListActivityLogsService";

class ListActivityLogsController {
  async handle(req: Request, res: Response) {
    const listActivityLogsService = new ListActivityLogsService();

    const result = await listActivityLogsService.execute({
      authUserId: req.userId,
      isSubUser: req.isSubUser,
      actorId: req.query.actor_id ? String(req.query.actor_id) : undefined,
      moduleName: req.query.module ? String(req.query.module) : undefined,
      search: req.query.search ? String(req.query.search) : undefined,
      startDate: req.query.startDate ? String(req.query.startDate) : undefined,
      endDate: req.query.endDate ? String(req.query.endDate) : undefined,
      page: Number(req.query.page || 0),
    });

    return res.json(result);
  }
}

export { ListActivityLogsController };
