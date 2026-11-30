import { Request, Response } from "express";
import { ListServicesClientService } from "../../services/Service/ListServicesClientService";

class ListServicesClientController {
  async handle(req: Request, res: Response) {
    const userId = req.userId;
    const { sector } = req.query;

    const listServicesClientService = new ListServicesClientService();

    const services = await listServicesClientService.execute({
      userId,
      sector: sector ? String(sector) : "",
    });

    return res.json(services);
  }
}

export { ListServicesClientController };
