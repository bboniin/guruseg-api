import prismaClient from "../../prisma";

interface CompanyRequest {
  userId: string;
  search: string;
  status: string;
  page: number;
}

class ListCompaniesService {
  async execute({ userId, search, page, status }: CompanyRequest) {
    const baseFilter: any = { collaborador_id: userId };

    if (search) {
      baseFilter.razao_social = {
        contains: search,
        mode: "insensitive",
      };
    }

    const filter: any = { ...baseFilter };

    if (status === "disponivel") {
      filter.OR = [{ order_id: null }, { order_id: 0 }];
    } else if (status) {
      filter.status = status;
    }

    const [
      companies,
      totalCompanies,
      totalCompaniesConfirmed,
      totalCompaniesAvailable,
      totalCompaniesPedding,
      totalCompaniesHandler,
    ] = await Promise.all([
      prismaClient.company.findMany({
        where: filter,
        orderBy: {
          update_at: "desc",
        },
        skip: page * 30,
        take: 30,
        include: {
          companySector: {
            orderBy: {
              create_at: "asc",
            },
          },
        },
      }),
      prismaClient.company.count({
        where: filter,
      }),
      prismaClient.company.count({
        where: { ...baseFilter, status: "confirmado" },
      }),
      prismaClient.company.count({
        where: { ...baseFilter, OR: [{ order_id: null }, { order_id: 0 }] },
      }),
      prismaClient.company.count({
        where: { ...baseFilter, status: "aguardando" },
      }),
      prismaClient.company.count({
        where: { ...baseFilter, status: "alteracao" },
      }),
    ]);

    return {
      companies,
      totalCompanies,
      infosTotalCompanies: {
        totalCompaniesConfirmed,
        totalCompaniesAvailable,
        totalCompaniesExpired: totalCompaniesAvailable,
        totalCompaniesPedding,
        totalCompaniesHandler,
      },
    };
  }
}

export { ListCompaniesService };
