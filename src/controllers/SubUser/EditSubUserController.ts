import { Request, Response } from "express";
import prismaClient from "../../prisma";
import { EditSubUserService } from "../../services/SubUser/EditSubUserService";

class EditSubUserController {
  async handle(req: Request, res: Response) {
    if (req.isSubUser) {
      return res
        .status(403)
        .json({ message: "Apenas a conta Matriz pode editar usuários." });
    }

    const admin = await prismaClient.admin.findFirst({
      where: { id: req.userId },
    });

    const editSubUserService = new EditSubUserService();

    const result = await editSubUserService.execute({
      id: req.params.id,
      masterUserId: req.userId,
      isAdmin: Boolean(admin),
      body: req.body,
      photoFilename: req.file?.filename,
    });

    return res.json(result);
  }
}

export { EditSubUserController };
