import { addDays } from "date-fns";
import prismaClient from "../../../prisma";
import S3Storage from "../../../utils/S3Storage";

interface AssociateRequest {
  filter: string;
  page: number;
  all: boolean;
}

class ListAssociatesService {
  async execute({ page, filter, all }: AssociateRequest) {
    let filterSearch = {};

    if (all) {
      const associates = await prismaClient.associate.findMany({
        where: {
          visible: true,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        orderBy: {
          create_at: "asc",
        },
      });
      const s3Storage = new S3Storage();
      const associatesResponse = await Promise.all(
        associates.map(async (associate: any) => {
          if (associate.photo) {
            associate["photo_url"] = await s3Storage.getTemporaryUrl(
              associate.photo,
              245,
            );
          }
          return associate;
        }),
      );
      return { associates: associatesResponse };
    }
    const trimmedFilter = String(filter || "").trim();
    if (trimmedFilter) {
      filterSearch["OR"] = [
        { name: { contains: trimmedFilter, mode: "insensitive" } },
        { email: { contains: trimmedFilter, mode: "insensitive" } },
        { accounting_name: { contains: trimmedFilter, mode: "insensitive" } },
        { phone_number: { contains: trimmedFilter, mode: "insensitive" } },
        { cpf: { contains: trimmedFilter, mode: "insensitive" } },
        { cnpj: { contains: trimmedFilter, mode: "insensitive" } },
        { city: { contains: trimmedFilter, mode: "insensitive" } },
      ];
    }

    const associatesTotal = await prismaClient.associate.count({
      where: {
        visible: true,
        ...filterSearch,
      },
    });

    const associates = await prismaClient.associate.findMany({
      where: {
        visible: true,
        ...filterSearch,
      },
      orderBy: {
        create_at: "asc",
      },
      skip: page * 30,
      take: 30,
    });
    const s3Storage = new S3Storage();
    const associatesResponse = await Promise.all(
      associates.map(async (associate) => {
        if (associate.photo) {
          associate["photo_url"] = await s3Storage.getTemporaryUrl(
            associate.photo,
            245,
          );
        }

        return associate;
      }),
    );
    return { associates: associatesResponse, associatesTotal };
  }
}

export { ListAssociatesService };
