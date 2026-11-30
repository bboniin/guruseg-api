import { Request, Response } from "express";
import { GetUserService } from "../../services/User/GetUserService";

class GetUserController {
  async handle(req: Request, res: Response) {
    const userId = req.userId;
    const isSubUser = Boolean(req.isSubUser);
    const subUserId = req.subUserId;

    const getUserService = new GetUserService();

    const user = await getUserService.execute({
      userId,
      isSubUser,
      subUserId,
    });

    return res.json(user);
  }
}

export { GetUserController };
