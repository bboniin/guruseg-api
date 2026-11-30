import { Request, Response } from "express";
import prismaClient from "../../prisma";
import { CreateSubUserService } from "../../services/SubUser/CreateSubUserService";

class CreateSubUserController {
  async handle(req: Request, res: Response) {
    if (req.isSubUser) {
      return res
        .status(403)
        .json({ message: "Apenas a conta Matriz pode cadastrar usuários." });
    }

    const admin = await prismaClient.admin.findFirst({
      where: { id: req.userId },
    });

    const targetMasterId =
      req.params?.userId || req.body?.master_user_id || req.body?.user_id;

    const masterUserId =
      admin && targetMasterId ? String(targetMasterId) : req.userId;

    const createSubUserService = new CreateSubUserService();

    const result = await createSubUserService.execute({
      masterUserId,
      isAdmin: Boolean(admin),
      body: req.body,
      photoFilename: req.file?.filename,
    });

    return res.json(result);
  }
}

export { CreateSubUserController };
