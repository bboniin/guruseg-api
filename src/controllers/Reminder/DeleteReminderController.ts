import { Request, Response } from "express";
import { DeleteReminderService } from "../../services/Reminder/DeleteReminderService";

class DeleteReminderController {
  async handle(req: Request, res: Response) {
    const { id } = req.params;

    const deleteReminderService = new DeleteReminderService();

    const userId = req.userId;

    const reminder = await deleteReminderService.execute({
      id,
      userId,
      isSubUser: req.isSubUser,
      subUserId: req.subUserId,
    });

    return res.json(reminder);
  }
}

export { DeleteReminderController };
