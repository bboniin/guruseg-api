import prismaClient from "../../prisma";

interface ListRequest {
  userId?: string;
  search?: string;
  status?: string;
  page?: number;
}

class ListPreliminaryCompaniesService {
  async execute({ userId, search, page = 0, status }: ListRequest) {
    const baseFilter: any = {};

    if (userId) {
      baseFilter.collaborador_id = userId;
    }

    if (search) {
      baseFilter.razao_social = {
        contains: search,
        mode: "insensitive",
      };
    }

    const finishedCondition = {
      OR: [
        { status: "confirmado" },
        {
          AND: [{ company_id: { not: null } }, { company_id: { not: "" } }],
        },
      ],
    };

    const availableCondition = {
      AND: [
        { status: { not: "confirmado" } },
        { OR: [{ company_id: null }, { company_id: "" }] },
      ],
    };

    let filter: any = { ...baseFilter };

    if (status === "disponivel") {
      filter = { ...baseFilter, ...availableCondition };
    } else if (status === "finalizado" || status === "confirmado") {
      filter = { ...baseFilter, ...finishedCondition };
    } else if (status) {
      filter.status = status;
    }

    const [
      companies,
      totalCompanies,
      totalCompaniesConfirmed,
      totalCompaniesAvailable,
    ] = await Promise.all([
      prismaClient.preliminaryCompany.findMany({
        where: filter,
        orderBy: {
          update_at: "desc",
        },
        skip: page * 30,
        take: 30,
        include: {
          functions: {
            orderBy: {
              create_at: "asc",
            },
          },
        },
      }),
      prismaClient.preliminaryCompany.count({
        where: filter,
      }),
      prismaClient.preliminaryCompany.count({
        where: { ...baseFilter, ...finishedCondition },
      }),
      prismaClient.preliminaryCompany.count({
        where: { ...baseFilter, ...availableCondition },
      }),
    ]);

    return {
      companies,
      totalCompanies,
      infosTotalCompanies: {
        totalCompaniesConfirmed,
        totalCompaniesFinished: totalCompaniesConfirmed,
        totalCompaniesAvailable,
        totalCompaniesExpired: totalCompaniesAvailable,
        totalCompaniesPedding: totalCompaniesAvailable,
      },
    };
  }
}

export { ListPreliminaryCompaniesService };
