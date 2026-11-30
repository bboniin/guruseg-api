import { endOfDay, startOfDay } from "date-fns";
import prismaClient from "../../prisma";
import S3Storage from "../../utils/S3Storage";

interface LeadRequest {
  page: number;
  userId: string;
  associateId?: string;
  tag?: string;
  search?: string;
  dateStart: string;
  dateEnd: string;
  status: string;
}

class ListLeadsAdminService {
  async execute({
    page,
    userId,
    associateId,
    tag,
    search,
    status,
    dateStart,
    dateEnd,
  }: LeadRequest) {
    const filter: any = {};

    if (userId) {
      filter["user_id"] = userId;
    }
    if (status) {
      filter["status"] = status;
    }
    if (associateId) {
      filter["leadMaster"] = {
        associate_id: associateId,
      };
    }
    if (tag) {
      if (tag.toLowerCase() === "associado") {
        filter["OR"] = [
          { tag: { equals: tag, mode: "insensitive" } },
          { leadMaster: { associate_id: { not: null } } },
        ];
      } else {
        filter["tag"] = { equals: tag, mode: "insensitive" };
      }
    }
    if (search) {
      const searchConditions = [
        { name: { contains: search, mode: "insensitive" } },
        { email: { contains: search, mode: "insensitive" } },
        { phone_number: { contains: search, mode: "insensitive" } },
        { cnpj: { contains: search, mode: "insensitive" } },
        { user: { name: { contains: search, mode: "insensitive" } } },
        {
          leadMaster: {
            associate: { name: { contains: search, mode: "insensitive" } },
          },
        },
      ];
      if (filter["OR"]) {
        filter["AND"] = [
          ...(filter["AND"] || []),
          { OR: filter["OR"] },
          { OR: searchConditions },
        ];
        delete filter["OR"];
      } else {
        filter["OR"] = searchConditions;
      }
    }
    if (dateStart && dateEnd) {
      const parsedStart = new Date(dateStart);
      const parsedEnd = new Date(dateEnd);
      if (
        !Number.isNaN(parsedStart.getTime()) &&
        !Number.isNaN(parsedEnd.getTime())
      ) {
        filter["create_at"] = {
          gte: startOfDay(parsedStart),
          lte: endOfDay(parsedEnd),
        };
      }
    }

    const listLeadsTotal = await prismaClient.lead.count({
      where: filter,
    });

    const listLeads = await prismaClient.lead.findMany({
      where: filter,
      skip: page * 30,
      take: 30,
      orderBy: {
        create_at: "desc",
      },
      include: {
        user: true,
        leadMaster: {
          include: {
            associate: true,
          },
        },
        reminders: true,
        contracts: {
          include: {
            services: true,
          },
        },
      },
    });

    const s3Storage = new S3Storage();
    const leadsFormatted = await Promise.all(
      listLeads.map(async (lead: any) => {
        if (lead.user?.photo) {
          lead.user["photo_url"] = await s3Storage.getTemporaryUrl(
            lead.user.photo,
            245,
          );
        }

        const associate = lead.leadMaster?.associate || null;
        if (associate?.photo) {
          associate["photo_url"] = await s3Storage.getTemporaryUrl(
            associate.photo,
            245,
          );
        }

        return {
          ...lead,
          associate_id: lead.leadMaster?.associate_id || null,
          associate,
        };
      }),
    );

    return { leads: leadsFormatted, leadsTotal: listLeadsTotal };
  }
}

export { ListLeadsAdminService };
