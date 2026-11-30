import { Request, Response } from "express";
import { ListSubUsersService } from "../../services/SubUser/ListSubUsersService";

class ListSubUsersController {
  async handle(req: Request, res: Response) {
    if (req.isSubUser) {
      return res
        .status(403)
        .json({ message: "Área exclusiva da conta Matriz." });
    }

    const page = Number(req.query.page || 0);
    const filter = String(req.query.filter || "");

    const listSubUsersService = new ListSubUsersService();

    const result = await listSubUsersService.execute({
      masterUserId: req.userId,
      page,
      filter,
    });

    return res.json(result);
  }
}

export { ListSubUsersController };
