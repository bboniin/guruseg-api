import prismaClient from "../../prisma";

export const VALID_REMINDER_TYPES = ["task", "lead", "order", "document"];

export const REMINDER_INCLUDE = {
  lead: {
    include: {
      contracts: true,
      reminders: true,
      user: {
        select: {
          id: true,
          name: true,
          email: true,
          photo: true,
        },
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
        select: {
          id: true,
          razao_social: true,
          nome_fantasia: true,
        },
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
};

export function parseBoolean(value: any): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    return normalized === "true" || normalized === "1";
  }
  return false;
}

export function normalizeTimeString(value: any): string | null {
  if (!value || typeof value !== "string") return null;
  const trimmed = value.trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;

  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (
    Number.isNaN(hours) ||
    Number.isNaN(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

export function parseDateOrNull(value: any): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return parsed;
}

export function normalizeReminderType(type?: string): string {
  const normalized = String(type || "task")
    .trim()
    .toLowerCase();
  if (VALID_REMINDER_TYPES.includes(normalized)) {
    return normalized;
  }
  return "task";
}

export interface ReminderActor {
  isAdmin: boolean;
  actorId: string;
  actorName: string | null;
  actorRole: "admin" | "cliente";
}

export async function resolveReminderActor(
  reqUserId: string,
  isSubUser?: boolean,
  subUserId?: string,
): Promise<ReminderActor> {
  if (!reqUserId) {
    return {
      isAdmin: false,
      actorId: "",
      actorName: null,
      actorRole: "cliente",
    };
  }

  if (isSubUser && subUserId) {
    const subUser = await prismaClient.subUser.findUnique({
      where: { id: subUserId },
      select: { id: true, name: true },
    });
    return {
      isAdmin: false,
      actorId: subUser?.id || subUserId,
      actorName: subUser?.name || null,
      actorRole: "cliente",
    };
  }

  const admin = await prismaClient.admin.findUnique({
    where: { id: reqUserId },
    select: { id: true, name: true },
  });

  if (admin) {
    return {
      isAdmin: true,
      actorId: admin.id,
      actorName: admin.name || "Administrador",
      actorRole: "admin",
    };
  }

  const user = await prismaClient.user.findUnique({
    where: { id: reqUserId },
    select: { id: true, name: true },
  });

  return {
    isAdmin: false,
    actorId: user?.id || reqUserId,
    actorName: user?.name || null,
    actorRole: "cliente",
  };
}
