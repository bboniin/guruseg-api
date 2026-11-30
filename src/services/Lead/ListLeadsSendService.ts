import { endOfDay, startOfDay } from "date-fns";
import prismaClient from "../../prisma";
import S3Storage from "../../utils/S3Storage";

interface LeadRequest {
  page: number;
  all: boolean;
  dateStart: string;
  dateEnd: string;
  tag: string;
  associate_id?: string;
}

class ListLeadsSendService {
  async execute({
    page,
    all,
    tag,
    associate_id,
    dateStart,
    dateEnd,
  }: LeadRequest) {
    const filter: any = {
      leads: {
        none: {},
      },
    };

    if (all) {
      const leads = await prismaClient.leadMaster.findMany({
        where: {
          leads: {
            none: {},
          },
        },
        orderBy: {
          name: "desc",
        },
      });

      return leads;
    }

    if (dateStart && dateEnd) {
      filter["create_at"] = {
        gte: startOfDay(new Date(dateStart)),
        lte: endOfDay(new Date(dateEnd)),
      };
    }

    if (tag) {
      filter["tag"] = tag;
    }

    if (associate_id) {
      filter["associate_id"] = associate_id;
    }

    const listLeadsTotal = await prismaClient.leadMaster.count({
      where: filter,
    });

    const listLeads = await prismaClient.leadMaster.findMany({
      where: filter,
      skip: page * 30,
      take: 30,
      orderBy: {
        create_at: "desc",
      },
      include: {
        associate: true,
        leads: {
          include: {
            user: true,
          },
          orderBy: {
            create_at: "desc",
          },
        },
      },
    });

    const s3Storage = new S3Storage();
    const leadsFormatted = await Promise.all(
      listLeads.map(async (lead: any) => {
        if (lead.associate?.photo) {
          lead.associate["photo_url"] = await s3Storage.getTemporaryUrl(
            lead.associate.photo,
            245,
          );
        }
        if (lead.leads?.[0]?.user?.photo) {
          lead.leads[0].user["photo_url"] = await s3Storage.getTemporaryUrl(
            lead.leads[0].user.photo,
            245,
          );
        }
        return lead;
      }),
    );

    return { leads: leadsFormatted, leadsTotal: listLeadsTotal };
  }
}

export { ListLeadsSendService };
