import { Request, Response } from "express";
import { EditUserService } from "../../services/User/EditUserService";

class EditUserController {
  async handle(req: Request, res: Response) {
    const { name, email, phone_number, city, state, password } = req.body;

    let photo = "";
    if (req.file) {
      photo = req.file.filename;
    }

    const userId = req.userId;

    const editUserService = new EditUserService();

    const user = await editUserService.execute({
      name,
      email,
      phone_number,
      city,
      state,
      password,
      photo,
      userId,
    });

    return res.json(user);
  }
}

export { EditUserController };
