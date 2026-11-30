import { Request, Response } from "express";
import { EditCollaboratorService } from "../../services/Collaborator/EditCollaboratorService";

class EditCollaboratorController {
  async handle(req: Request, res: Response) {
    const { name, email, phone_number, password } = req.body;

    let photo = "";
    if (req.file) {
      photo = req.file.filename;
    }

    const collaboratorId = req.userId;

    const editCollaboratorService = new EditCollaboratorService();

    const collaborator = await editCollaboratorService.execute({
      name,
      email,
      phone_number,
      password,
      photo,
      collaboratorId,
    });

    return res.json(collaborator);
  }
}

export { EditCollaboratorController };
