import prismaClient from "../../prisma";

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

    const parseArray = (value: any): any[] => {
      if (Array.isArray(value)) return value;
      if (typeof value !== "string" || !value.trim()) return [];
      try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    };

    return {
      ...form,
      new_functions: parseArray(form.new_functions),
      current_staff: parseArray(form.current_staff),
    };
  }
}

export { GetRenewalFormService };
