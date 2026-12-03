import { Request, Response } from "express";
import { ListRemindersService } from "../../services/Reminder/ListRemindersService";

class ListRemindersController {
  async handle(req: Request, res: Response) {
    const {
      page,
      all,
      dateStart,
      dateEnd,
      lead_id,
      order_id,
      type,
      status,
      search,
      has_time,
      user_id,
    } = req.query;

    const userId = req.userId;

    const listRemindersService = new ListRemindersService();

    const reminders = await listRemindersService.execute({
      page: Number(page) || 0,
      all: all === "true" || all === "1",
      userId: userId ? String(userId) : "",
      target_user_id: user_id ? String(user_id) : "",
      lead_id: lead_id ? String(lead_id) : "",
      type: type ? String(type) : "",
      order_id: Number(order_id) || 0,
      dateEnd: dateEnd ? String(dateEnd) : "",
      dateStart: dateStart ? String(dateStart) : "",
      status: status ? String(status) : "",
      search: search ? String(search) : "",
      has_time: has_time !== undefined ? String(has_time) : "",
      isSubUser: req.isSubUser,
      subUserId: req.subUserId,
    });

    return res.json(reminders);
  }
}

export { ListRemindersController };
