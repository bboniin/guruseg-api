import { Request, Response } from "express";
import { EditOwnSubUserService } from "../../services/SubUser/EditOwnSubUserService";

class EditOwnSubUserController {
  async handle(req: Request, res: Response) {
    if (!req.isSubUser || !req.subUserId) {
      return res
        .status(403)
        .json({ message: "Rota exclusiva para perfil do usuário vinculado." });
    }

    const editOwnSubUserService = new EditOwnSubUserService();

    const result = await editOwnSubUserService.execute({
      subUserId: req.subUserId,
      body: req.body,
      photoFilename: req.file?.filename,
    });

    return res.json(result);
  }
}

export { EditOwnSubUserController };
