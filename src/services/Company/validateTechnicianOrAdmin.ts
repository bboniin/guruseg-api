import prismaClient from "../../prisma";

async function validateTechnicianOrAdmin(userId: string) {
  if (!userId) {
    throw new Error("Usuário não autenticado");
  }

  const [collaborator, admin] = await Promise.all([
    prismaClient.collaborator.findFirst({ where: { id: userId } }),
    prismaClient.admin.findFirst({ where: { id: userId } }),
  ]);

  if (!collaborator && !admin) {
    throw new Error("Ação restrita para técnicos ou administradores");
  }
}

export { validateTechnicianOrAdmin };
