import prismaClient from "../../prisma";

interface CreateRenewalFormRequest {
  payload: any;
  authUserId: string;
}

class CreateRenewalFormService {
  async execute({ payload, authUserId }: CreateRenewalFormRequest) {
    const cnpj = String(payload.cnpj || "").replace(/\D/g, "");
    const razao_social = String(payload.razao_social || "").trim();

    if (cnpj.length !== 14) {
      throw new Error("Informe um CNPJ válido (14 dígitos).");
    }

    if (!razao_social) {
      throw new Error("Informe a Razão Social da empresa.");
    }

    const admin = await prismaClient.admin.findFirst({
      where: { id: authUserId },
    });

    const ownerUserId = admin ? payload.user_id || null : authUserId;

    let validUserId: string | null = null;
    if (ownerUserId) {
      const userExists = await prismaClient.user.findUnique({
        where: { id: ownerUserId },
        select: { id: true },
      });
      if (userExists) {
        validUserId = userExists.id;
      }
    }

    const toBool = (value: any): boolean => {
      if (typeof value === "boolean") return value;
      if (typeof value === "number") return value === 1;
      if (typeof value === "string") {
        const norm = value.trim().toLowerCase();
        return norm === "true" || norm === "1";
      }
      return false;
    };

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

    const hasRegistrationChanges = toBool(payload.has_registration_changes);
    const hasStaffChanges = toBool(payload.has_staff_changes);
    const hasNewFunction = hasStaffChanges && toBool(payload.has_new_function);
    const hasNewSector = hasStaffChanges && toBool(payload.has_new_sector);
    const hasExcludedFunction =
      hasStaffChanges && toBool(payload.has_excluded_function);
    const hasExcludedSector =
      hasStaffChanges && toBool(payload.has_excluded_sector);

    const newFunctionsArray = hasNewFunction
      ? parseArray(payload.new_functions)
      : [];
    const currentStaffArray = parseArray(payload.current_staff);

    const totals = currentStaffArray.reduce(
      (acc: { total: number; male: number; female: number }, row: any) => {
        const m = Math.max(0, Number(row?.masculino || 0));
        const f = Math.max(0, Number(row?.feminino || 0));
        acc.male += m;
        acc.female += f;
        acc.total += m + f;
        return acc;
      },
      { total: 0, male: 0, female: 0 },
    );

    const created = await prismaClient.renewalForm.create({
      data: {
        user_id: validUserId,
        cnpj,
        razao_social,
        has_registration_changes: hasRegistrationChanges,
        razao_social_nova: hasRegistrationChanges
          ? String(payload.razao_social_nova || "").trim()
          : "",
        endereco_novo: hasRegistrationChanges
          ? String(payload.endereco_novo || "").trim()
          : "",
        cnae_novo: hasRegistrationChanges
          ? String(payload.cnae_novo || "").trim()
          : "",
        telefone_novo: hasRegistrationChanges
          ? String(payload.telefone_novo || "").trim()
          : "",
        email_novo: hasRegistrationChanges
          ? String(payload.email_novo || "").trim().toLowerCase()
          : "",
        responsavel_assinante_novo: hasRegistrationChanges
          ? String(payload.responsavel_assinante_novo || "").trim()
          : "",
        has_staff_changes: hasStaffChanges,
        has_new_function: hasNewFunction,
        new_functions: JSON.stringify(newFunctionsArray),
        has_new_sector: hasNewSector,
        new_sectors_description: hasNewSector
          ? String(payload.new_sectors_description || "").trim()
          : "",
        has_excluded_function: hasExcludedFunction,
        excluded_functions_description: hasExcludedFunction
          ? String(payload.excluded_functions_description || "").trim()
          : "",
        has_excluded_sector: hasExcludedSector,
        excluded_sectors_description: hasExcludedSector
          ? String(payload.excluded_sectors_description || "").trim()
          : "",
        current_staff: JSON.stringify(currentStaffArray),
        total_collaborators:
          Number(payload.total_collaborators ?? totals.total) || totals.total,
        total_male: Number(payload.total_male ?? totals.male) || totals.male,
        total_female:
          Number(payload.total_female ?? totals.female) || totals.female,
        observation: String(payload.observation || "").trim(),
      },
    });

    return {
      ...created,
      new_functions: parseArray(created.new_functions),
      current_staff: parseArray(created.current_staff),
    };
  }
}

export { CreateRenewalFormService };
