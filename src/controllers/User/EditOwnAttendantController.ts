import { Request, Response } from "express";
import { EditOwnAttendantService } from "../../services/User/EditOwnAttendantService";

class EditOwnAttendantController {
  async handle(req: Request, res: Response) {
    const { name, email, password } = req.body;
    const photo = req.file?.filename || "";

    const editOwnAttendantService = new EditOwnAttendantService();

    const result = await editOwnAttendantService.execute({
      attendantId: req.userId,
      name,
      email,
      password,
      photo,
    });

    return res.json(result);
  }
}

export { EditOwnAttendantController };
