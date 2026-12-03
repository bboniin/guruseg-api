import { endOfDay, startOfDay, addDays } from "date-fns";
import prismaClient from "../../prisma";

interface ReminderRequest {
  page: number;
  all?: boolean;
  userId: string;
  target_user_id?: string;
  isAdminRoute?: boolean;
  dateStart: string;
  dateEnd: string;
  status: string;
  order_id: number;
  type: string;
  lead_id: string;
  search?: string;
  has_time?: string;
  isSubUser?: boolean;
  subUserId?: string;
}

class ListRemindersService {
  async execute({
    page,
    all,
    userId,
    target_user_id,
    isAdminRoute,
    status,
    lead_id,
    dateStart,
    dateEnd,
    type,
    order_id,
    search,
    has_time,
    isSubUser,
  }: ReminderRequest) {
    let isAdmin = Boolean(isAdminRoute);
    if (!isAdmin && !isSubUser && userId) {
      const admin = await prismaClient.admin.findUnique({
        where: { id: userId },
        select: { id: true },
      });
      isAdmin = Boolean(admin);
    }

    const andConditions: any[] = [];

    if (isAdmin) {
      if (target_user_id) {
        andConditions.push({ user_id: target_user_id });
      }
    } else {
      andConditions.push({ user_id: userId });
    }

    if (type) {
      andConditions.push({ type });
    }

    if (order_id) {
      andConditions.push({ order_id });
    }

    if (lead_id) {
      andConditions.push({ lead_id });
    }

    if (has_time === "true" || has_time === "false") {
      andConditions.push({ has_time: has_time === "true" });
    }

    const trimmedSearch = String(search || "").trim();
    if (trimmedSearch) {
      andConditions.push({
        OR: [
          { name: { contains: trimmedSearch, mode: "insensitive" } },
          { description: { contains: trimmedSearch, mode: "insensitive" } },
        ],
      });
    }

    const parsedDateStart =
      dateStart && !Number.isNaN(new Date(dateStart).getTime())
        ? new Date(dateStart)
        : null;
    const parsedDateEnd =
      dateEnd && !Number.isNaN(new Date(dateEnd).getTime())
        ? new Date(dateEnd)
        : null;

    if (parsedDateStart && parsedDateEnd) {
      andConditions.push({
        date: {
          gte: startOfDay(parsedDateStart),
          lte: endOfDay(parsedDateEnd),
        },
      });
    } else if (parsedDateStart) {
      andConditions.push({
        date: {
          gte: startOfDay(parsedDateStart),
        },
      });
    } else if (parsedDateEnd) {
      andConditions.push({
        date: {
          lte: endOfDay(parsedDateEnd),
        },
      });
    }

    if (status) {
      switch (status) {
        case "vencido": {
          andConditions.push({ confirm: false });
          andConditions.push({
            date: {
              lt: startOfDay(new Date()),
            },
          });
          break;
        }
        case "avencer": {
          andConditions.push({ confirm: false });
          andConditions.push({
            date: {
              gte: startOfDay(new Date()),
              lte: endOfDay(addDays(new Date(), 15)),
            },
          });
          break;
        }
        case "pendente": {
          andConditions.push({ confirm: false });
          andConditions.push({
            date: {
              gte: startOfDay(new Date()),
            },
          });
          break;
        }
        case "aberto": {
          andConditions.push({ confirm: false });
          break;
        }
        case "concluido": {
          andConditions.push({ confirm: true });
          break;
        }
      }
    }

    const where = andConditions.length > 0 ? { AND: andConditions } : {};

    const listRemindersTotal = await prismaClient.reminder.count({
      where,
    });

    const listReminders = await prismaClient.reminder.findMany({
      where,
      ...(!all && {
        skip: page * 30,
        take: 30,
      }),
      orderBy: [{ date: "asc" }, { has_time: "asc" }, { time: "asc" }],
      include: {
        lead: {
          include: {
            contracts: true,
            reminders: true,
            user: {
              select: { id: true, name: true, email: true, photo: true },
            },
            leadMaster: {
              include: {
                associate: {
                  select: {
                    id: true,
                    name: true,
                    email: true,
                    phone_number: true,
                  },
                },
              },
            },
          },
        },
        order: {
          select: {
            id: true,
            name: true,
            status: true,
            type: true,
            delivery_date: true,
            enterprise: {
              select: { id: true, razao_social: true, nome_fantasia: true },
            },
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            phone_number: true,
            photo: true,
            category: true,
          },
        },
      },
    });

    return { reminders: listReminders, remindersTotal: listRemindersTotal };
  }
}

export { ListRemindersService };
