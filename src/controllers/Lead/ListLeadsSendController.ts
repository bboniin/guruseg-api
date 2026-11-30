import { Request, Response } from "express";
import { ListLeadsSendService } from "../../services/Lead/ListLeadsSendService";

class ListLeadsSendController {
  async handle(req: Request, res: Response) {
    const { page, all, dateStart, tag, associate_id, dateEnd } = req.query;

    const listLeadsSendService = new ListLeadsSendService();

    const leads = await listLeadsSendService.execute({
      page: Number(page) || 0,
      all: all == "true",
      dateEnd: dateEnd ? String(dateEnd) : "",
      tag: tag ? String(tag) : "",
      associate_id: associate_id ? String(associate_id) : "",
      dateStart: dateStart ? String(dateStart) : "",
    });

    return res.json(leads);
  }
}

export { ListLeadsSendController };
