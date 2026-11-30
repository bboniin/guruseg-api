import { Request, Response } from "express";
import { EditOwnAdminService } from "../../services/User/EditOwnAdminService";

class EditOwnAdminController {
  async handle(req: Request, res: Response) {
    const { name, email, password } = req.body;
    const photo = req.file?.filename || "";

    const editOwnAdminService = new EditOwnAdminService();

    const result = await editOwnAdminService.execute({
      adminId: req.userId,
      name,
      email,
      password,
      photo,
    });

    return res.json(result);
  }
}

export { EditOwnAdminController };
