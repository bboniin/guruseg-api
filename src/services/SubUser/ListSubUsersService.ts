import prismaClient from "../../prisma";
import S3Storage from "../../utils/S3Storage";
import { attachPhotoUrl } from "./subUserHelpers";

interface ListSubUsersRequest {
  masterUserId: string;
  page?: number;
  filter?: string;
}

class ListSubUsersService {
  async execute({
    masterUserId,
    page = 0,
    filter = "",
  }: ListSubUsersRequest) {
    const master = await prismaClient.user.findUnique({
      where: { id: masterUserId },
      select: { id: true, max_sub_users: true },
    });

    if (!master) {
      throw new Error("Conta Matriz não encontrada.");
    }

    const where: any = {
      master_user_id: masterUserId,
      visible: true,
    };

    if (filter && filter.trim()) {
      const q = filter.trim();
      where.OR = [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ];
    }

    const [rows, subUsersTotal] = await Promise.all([
      prismaClient.subUser.findMany({
        where,
        orderBy: { create_at: "desc" },
        skip: page * 30,
        take: 30,
      }),
      prismaClient.subUser.count({ where }),
    ]);

    const s3Storage = new S3Storage();
    const subUsers = await Promise.all(
      rows.map((item) => attachPhotoUrl(item, s3Storage)),
    );

    return {
      subUsers,
      subUsersTotal,
      max_sub_users: Number(master.max_sub_users || 0),
    };
  }
}

export { ListSubUsersService };
