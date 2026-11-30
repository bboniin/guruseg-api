import prismaClient from "../../prisma";

interface DeleteRenewalFormRequest {
  id: string;
}

class DeleteRenewalFormService {
  async execute({ id }: DeleteRenewalFormRequest) {
    if (!id) {
      throw new Error("ID do formulário de renovação não fornecido.");
    }

    const existing = await prismaClient.renewalForm.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new Error("Formulário de renovação não encontrado.");
    }

    if (existing.order_id) {
      throw new Error(
        "Este formulário já está vinculado a uma OS e não pode ser excluído.",
      );
    }

    await prismaClient.renewalForm.delete({
      where: { id },
    });

    return { message: "Formulário de renovação excluído com sucesso." };
  }
}

export { DeleteRenewalFormService };
