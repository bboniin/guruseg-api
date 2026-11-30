import { Request, Response } from "express";
import { ListRenewalFormsService } from "../../services/RenewalForm/ListRenewalFormsService";

class ListRenewalFormsController {
  async handle(req: Request, res: Response) {
    const page = Number(req.query.page || 0);
    const search = String(req.query.search || "");
    const available =
      req.query.available !== undefined
        ? String(req.query.available)
        : undefined;
    const all = String(req.query.all || "") === "true";

    const listRenewalFormsService = new ListRenewalFormsService();

    const result = await listRenewalFormsService.execute({
      authUserId: req.userId,
      page,
      search,
      available,
      all,
    });

    return res.json(result);
  }
}

export { ListRenewalFormsController };
