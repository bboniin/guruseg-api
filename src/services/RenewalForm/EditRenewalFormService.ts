import prismaClient from "../../prisma";

interface EditRenewalFormRequest {
  id: string;
  payload: any;
}

class EditRenewalFormService {
  async execute({ id, payload }: EditRenewalFormRequest) {
    if (!id) {
      throw new Error("ID do formulário de renovação não fornecido.");
    }

    const existing = await prismaClient.renewalForm.findUnique({
      where: { id },
    });

    if (!existing) {
      throw new Error("Formulário de renovação não encontrado.");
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

    const payloadKeys = Object.keys(payload || {});
    const isLinkingOrderOnly =
      payloadKeys.length === 1 && payloadKeys[0] === "order_id";

    if (existing.order_id && !isLinkingOrderOnly) {
      throw new Error(
        `Este formulário já está vinculado à OS #${existing.order_id} e não pode mais ser editado.`,
      );
    }

    if (isLinkingOrderOnly) {
      if (existing.order_id && existing.order_id !== Number(payload.order_id)) {
        throw new Error(
          `Este formulário já está vinculado à OS #${existing.order_id}.`,
        );
      }

      const linked = await prismaClient.renewalForm.update({
        where: { id },
        data: {
          order_id: payload.order_id ? Number(payload.order_id) : null,
        },
      });
      return {
        ...linked,
        new_functions: parseArray(linked.new_functions),
        current_staff: parseArray(linked.current_staff),
      };
    }

    const cnpj =
      payload.cnpj !== undefined
        ? String(payload.cnpj).replace(/\D/g, "")
        : existing.cnpj;
    const razao_social =
      payload.razao_social !== undefined
        ? String(payload.razao_social).trim()
        : existing.razao_social;

    const hasRegistrationChanges =
      payload.has_registration_changes !== undefined
        ? toBool(payload.has_registration_changes)
        : existing.has_registration_changes;

    const hasStaffChanges =
      payload.has_staff_changes !== undefined
        ? toBool(payload.has_staff_changes)
        : existing.has_staff_changes;

    const hasNewFunction =
      hasStaffChanges &&
      (payload.has_new_function !== undefined
        ? toBool(payload.has_new_function)
        : existing.has_new_function);

    const hasNewSector =
      hasStaffChanges &&
      (payload.has_new_sector !== undefined
        ? toBool(payload.has_new_sector)
        : existing.has_new_sector);

    const hasExcludedFunction =
      hasStaffChanges &&
      (payload.has_excluded_function !== undefined
        ? toBool(payload.has_excluded_function)
        : existing.has_excluded_function);

    const hasExcludedSector =
      hasStaffChanges &&
      (payload.has_excluded_sector !== undefined
        ? toBool(payload.has_excluded_sector)
        : existing.has_excluded_sector);

    const newFunctionsArray = hasNewFunction
      ? payload.new_functions !== undefined
        ? parseArray(payload.new_functions)
        : parseArray(existing.new_functions)
      : [];

    const currentStaffArray =
      payload.current_staff !== undefined
        ? parseArray(payload.current_staff)
        : parseArray(existing.current_staff);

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

    const updated = await prismaClient.renewalForm.update({
      where: { id },
      data: {
        cnpj,
        razao_social,
        has_registration_changes: hasRegistrationChanges,
        razao_social_nova: hasRegistrationChanges
          ? payload.razao_social_nova !== undefined
            ? String(payload.razao_social_nova || "").trim()
            : existing.razao_social_nova
          : "",
        endereco_novo: hasRegistrationChanges
          ? payload.endereco_novo !== undefined
            ? String(payload.endereco_novo || "").trim()
            : existing.endereco_novo
          : "",
        cnae_novo: hasRegistrationChanges
          ? payload.cnae_novo !== undefined
            ? String(payload.cnae_novo || "").trim()
            : existing.cnae_novo
          : "",
        telefone_novo: hasRegistrationChanges
          ? payload.telefone_novo !== undefined
            ? String(payload.telefone_novo || "").trim()
            : existing.telefone_novo
          : "",
        email_novo: hasRegistrationChanges
          ? payload.email_novo !== undefined
            ? String(payload.email_novo || "").trim().toLowerCase()
            : existing.email_novo
          : "",
        responsavel_assinante_novo: hasRegistrationChanges
          ? payload.responsavel_assinante_novo !== undefined
            ? String(payload.responsavel_assinante_novo || "").trim()
            : existing.responsavel_assinante_novo
          : "",
        has_staff_changes: hasStaffChanges,
        has_new_function: hasNewFunction,
        new_functions: JSON.stringify(newFunctionsArray),
        has_new_sector: hasNewSector,
        new_sectors_description: hasNewSector
          ? payload.new_sectors_description !== undefined
            ? String(payload.new_sectors_description || "").trim()
            : existing.new_sectors_description
          : "",
        has_excluded_function: hasExcludedFunction,
        excluded_functions_description: hasExcludedFunction
          ? payload.excluded_functions_description !== undefined
            ? String(payload.excluded_functions_description || "").trim()
            : existing.excluded_functions_description
          : "",
        has_excluded_sector: hasExcludedSector,
        excluded_sectors_description: hasExcludedSector
          ? payload.excluded_sectors_description !== undefined
            ? String(payload.excluded_sectors_description || "").trim()
            : existing.excluded_sectors_description
          : "",
        current_staff: JSON.stringify(currentStaffArray),
        total_collaborators: totals.total,
        total_male: totals.male,
        total_female: totals.female,
        observation:
          payload.observation !== undefined
            ? String(payload.observation || "").trim()
            : existing.observation,
        ...(payload.order_id !== undefined
          ? { order_id: payload.order_id ? Number(payload.order_id) : null }
          : {}),
      },
    });

    return {
      ...updated,
      new_functions: parseArray(updated.new_functions),
      current_staff: parseArray(updated.current_staff),
    };
  }
}

export { EditRenewalFormService };
