import { Request, Response } from "express";
import { ListSubUsersService } from "../../services/SubUser/ListSubUsersService";

class ListAdminSubUsersController {
  async handle(req: Request, res: Response) {
    const masterUserId = req.params.userId;
    const page = Number(req.query.page || 0);
    const filter = String(req.query.filter || "");

    const listSubUsersService = new ListSubUsersService();

    const result = await listSubUsersService.execute({
      masterUserId,
      page,
      filter,
    });

    return res.json(result);
  }
}

export { ListAdminSubUsersController };
