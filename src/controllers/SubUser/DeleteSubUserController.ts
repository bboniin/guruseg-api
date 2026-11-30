import { Request, Response } from "express";
import prismaClient from "../../prisma";
import { DeleteSubUserService } from "../../services/SubUser/DeleteSubUserService";

class DeleteSubUserController {
  async handle(req: Request, res: Response) {
    if (req.isSubUser) {
      return res
        .status(403)
        .json({ message: "Apenas a conta Matriz pode excluir usuários." });
    }

    const admin = await prismaClient.admin.findFirst({
      where: { id: req.userId },
    });

    const deleteSubUserService = new DeleteSubUserService();

    const result = await deleteSubUserService.execute({
      id: req.params.id,
      masterUserId: req.userId,
      isAdmin: Boolean(admin),
    });

    return res.json(result);
  }
}

export { DeleteSubUserController };
