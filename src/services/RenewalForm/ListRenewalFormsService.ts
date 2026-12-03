import prismaClient from "../../prisma";

interface ListRenewalFormsRequest {
  authUserId: string;
  page?: number;
  search?: string;
  available?: string;
  all?: boolean;
}

class ListRenewalFormsService {
  async execute({
    authUserId,
    page = 0,
    search = "",
    available,
    all = false,
  }: ListRenewalFormsRequest) {
    const admin = await prismaClient.admin.findFirst({
      where: { id: authUserId },
    });

    const baseWhere: any = {};

    if (!admin) {
      baseWhere.user_id = authUserId;
    }

    if (search && search.trim()) {
      const q = search.trim();
      const digits = q.replace(/\D/g, "");
      baseWhere.OR = [
        { razao_social: { contains: q, mode: "insensitive" } },
        { cnpj: { contains: digits || q, mode: "insensitive" } },
      ];
    }

    const where: any = { ...baseWhere };
    if (available === "true") {
      where.order_id = null;
    } else if (available === "false") {
      where.order_id = { not: null };
    }

    const queryOptions: any = {
      where,
      orderBy: {
        create_at: "desc",
      },
    };

    if (!all) {
      queryOptions.skip = page * 30;
      queryOptions.take = 30;
    }

    const [rows, totalRenewalForms, totalPending, totalLinked] =
      await Promise.all([
        prismaClient.renewalForm.findMany(queryOptions),
        prismaClient.renewalForm.count({ where }),
        prismaClient.renewalForm.count({
          where: { ...baseWhere, order_id: null },
        }),
        prismaClient.renewalForm.count({
          where: { ...baseWhere, order_id: { not: null } },
        }),
      ]);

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
      renewalForms: rows.map((record) => ({
        ...record,
        new_functions: parseArray(record.new_functions),
        current_staff: parseArray(record.current_staff),
      })),
      totalRenewalForms,
      infosRenewalForms: {
        totalPending,
        totalLinked,
      },
    };
  }
}

export { ListRenewalFormsService };
