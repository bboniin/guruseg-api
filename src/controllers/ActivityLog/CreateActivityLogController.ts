import { Request, Response } from "express";
import { CreateActivityLogService } from "../../services/ActivityLog/CreateActivityLogService";

class CreateActivityLogController {
  async handle(req: Request, res: Response) {
    const createActivityLogService = new CreateActivityLogService();

    const result = await createActivityLogService.execute({
      authUserId: req.userId,
      isSubUser: req.isSubUser,
      subUserId: req.subUserId,
      body: req.body,
    });

    return res.json(result);
  }
}

export { CreateActivityLogController };
