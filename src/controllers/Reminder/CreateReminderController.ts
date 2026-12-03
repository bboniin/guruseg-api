import { Request, Response } from "express";
import { CreateReminderService } from "../../services/Reminder/CreateReminderService";

class CreateReminderController {
  async handle(req: Request, res: Response) {
    const {
      name,
      description,
      date,
      expiration_date,
      type,
      order_id,
      lead_id,
      has_time,
      time,
      end_time,
      user_id,
    } = req.body;

    const userId = req.userId;

    const createReminderService = new CreateReminderService();

    const reminder = await createReminderService.execute({
      name,
      description,
      date,
      lead_id,
      userId,
      target_user_id: user_id,
      expiration_date,
      type,
      order_id,
      has_time,
      time,
      end_time,
      isSubUser: req.isSubUser,
      subUserId: req.subUserId,
    });

    return res.json(reminder);
  }
}

export { CreateReminderController };
