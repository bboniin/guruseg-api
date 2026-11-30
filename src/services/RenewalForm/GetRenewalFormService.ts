import prismaClient from "../../prisma";
import { serializeRenewalForm } from "./renewalFormHelpers";

interface GetRenewalFormRequest {
  id: string;
}

class GetRenewalFormService {
  async execute({ id }: GetRenewalFormRequest) {
    if (!id) {
      throw new Error("ID do formulário de renovação não fornecido.");
    }

    const form = await prismaClient.renewalForm.findUnique({
      where: { id },
    });

    if (!form) {
      throw new Error("Formulário de renovação não encontrado.");
    }

    return serializeRenewalForm(form);
  }
}

export { GetRenewalFormService };
