import { Request, Response } from "express";
import { CreateCompanyRiskService } from "../../services/Company/CreateCompanyRiskService";

class CreateCompanyRiskController {
  async handle(req: Request, res: Response) {
    const { sector_id } = req.params;
    const {
      name,
      type,
      description,
      fonte_geradora,
      perigos,
      probabilidade,
      efeito,
      epcs,
      epis,
      tipo_exposicao,
      tempo_exposicao,
      medidas_controle,
    } = req.body;

    const createCompanyRiskService = new CreateCompanyRiskService();

    const risk = await createCompanyRiskService.execute({
      sector_id,
      name,
      type,
      description,
      fonte_geradora,
      perigos,
      probabilidade,
      efeito,
      epcs,
      epis,
      tipo_exposicao,
      tempo_exposicao,
      medidas_controle,
      userId: req.userId,
    });

    return res.json(risk);
  }
}

export { CreateCompanyRiskController };
