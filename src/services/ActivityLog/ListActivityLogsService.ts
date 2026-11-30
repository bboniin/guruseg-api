import prismaClient from "../../prisma";

interface ListActivityLogsRequest {
  authUserId: string;
  isSubUser?: boolean;
  actorId?: string;
  moduleName?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
}

class ListActivityLogsService {
  async execute({
    authUserId,
    isSubUser,
    actorId,
    moduleName,
    search,
    startDate,
    endDate,
    page = 0,
  }: ListActivityLogsRequest) {
    if (isSubUser) {
      return { logs: [], total: 0 };
    }

    const [admin, masterUser] = await Promise.all([
      prismaClient.admin.findUnique({
        where: { id: authUserId },
        select: { id: true },
      }),
      prismaClient.user.findUnique({
        where: { id: authUserId },
        select: { id: true },
      }),
    ]);

    const where: any = {};

    if (admin) {
      where.actor_type = "admin";
    } else if (masterUser) {
      where.actor_type = "sub_user";
      where.master_user_id = masterUser.id;
    } else {
      return { logs: [], total: 0 };
    }

    if (actorId) {
      where.actor_id = actorId;
    }

    if (moduleName) {
      where.module = moduleName;
    }

    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { description: { contains: q, mode: "insensitive" } },
        { actor_name: { contains: q, mode: "insensitive" } },
        { actor_email: { contains: q, mode: "insensitive" } },
        { module: { contains: q, mode: "insensitive" } },
      ];
    }

    if (startDate || endDate) {
      where.create_at = {};
      if (startDate) {
        const s = new Date(startDate);
        if (!Number.isNaN(s.getTime())) {
          where.create_at.gte = s;
        }
      }
      if (endDate) {
        const e = new Date(endDate);
        if (!Number.isNaN(e.getTime())) {
          where.create_at.lte = e;
        }
      }
    }

    const [logs, total] = await Promise.all([
      prismaClient.activityLog.findMany({
        where,
        orderBy: { create_at: "desc" },
        skip: page * 30,
        take: 30,
      }),
      prismaClient.activityLog.count({ where }),
    ]);

    return {
      logs,
      total,
    };
  }
}

export { ListActivityLogsService };
