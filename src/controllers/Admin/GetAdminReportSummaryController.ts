import { Request, Response } from "express";
import { GetAdminReportSummaryService } from "../../services/Admin/GetAdminReportSummaryService";

class GetAdminReportSummaryController {
  async handle(req: Request, res: Response) {
    const { startDate, endDate, user_id } = req.query;

    const service = new GetAdminReportSummaryService();

    const summary = await service.execute({
      startDate: startDate ? String(startDate) : "",
      endDate: endDate ? String(endDate) : "",
      user_id: user_id ? String(user_id) : undefined,
    });

    return res.json(summary);
  }
}

export { GetAdminReportSummaryController };
