import prismaClient from "../../prisma";

interface CreateActivityLogRequest {
  authUserId: string;
  isSubUser?: boolean;
  subUserId?: string;
  body: any;
}

class CreateActivityLogService {
  async execute({
    authUserId,
    isSubUser,
    subUserId,
    body,
  }: CreateActivityLogRequest) {
    let actor_id = "";
    let actor_name = "";
    let actor_email = "";
    let actor_type = "";
    let master_user_id: string | null = null;

    if (isSubUser && subUserId) {
      const sub = await prismaClient.subUser.findUnique({
        where: { id: subUserId },
        select: { id: true, name: true, email: true, master_user_id: true },
      });
      if (!sub) return { logged: false };
      actor_id = sub.id;
      actor_name = sub.name;
      actor_email = sub.email;
      actor_type = "sub_user";
      master_user_id = sub.master_user_id;
    } else {
      const admin = await prismaClient.admin.findUnique({
        where: { id: authUserId },
        select: { id: true, name: true, email: true },
      });
      if (!admin) return { logged: false };
      actor_id = admin.id;
      actor_name = admin.name;
      actor_email = admin.email;
      actor_type = "admin";
      master_user_id = null;
    }

    const description = String(body?.description || "").trim();
    if (!description) {
      return { logged: false };
    }

    const created = await prismaClient.activityLog.create({
      data: {
        actor_id,
        actor_name: actor_name || String(body?.actor_name || ""),
        actor_email: actor_email || String(body?.actor_email || ""),
        actor_type,
        master_user_id,
        action: String(body?.action || "UPDATE").toUpperCase(),
        module: String(body?.module || "Sistema"),
        description,
        method: String(body?.method || "").toUpperCase(),
        path: String(body?.path || ""),
        entity_id: body?.entity_id ? String(body.entity_id) : "",
      },
    });

    return created;
  }
}

export { CreateActivityLogService };
