import prismaClient from "../../prisma";
import S3Storage from "../../utils/S3Storage";

const PERMISSION_KEYS = [
  "view_orders_enabled",
  "create_order_enabled",
  "financial_enabled",
  "leads_enabled",
  "crm_enabled",
  "contracts_enabled",
  "marketing_enabled",
  "enterprises_enabled",
  "esocial_enabled",
  "diagnostics_enabled",
  "forms_enabled",
  "reminders_enabled",
  "tickets_enabled",
  "courses_enabled",
  "credentials_enabled",
] as const;

function toBool(value: any, defaultVal = false): boolean {
  if (value === undefined || value === null) return defaultVal;
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value === "string") {
    const norm = value.trim().toLowerCase();
    return norm === "true" || norm === "1";
  }
  return defaultVal;
}

function extractPermissionsFromBody(body: any) {
  const perms: Record<string, boolean> = {};
  for (const key of PERMISSION_KEYS) {
    perms[key] = toBool(body?.[key], false);
  }
  return perms;
}

async function attachPhotoUrl(record: any, s3Storage: S3Storage) {
  if (!record) return null;
  const copy = { ...record };
  delete copy.password;
  copy.photo_url = record.photo
    ? await s3Storage.getTemporaryUrl(record.photo, 245)
    : "";
  return copy;
}

async function assertEmailAvailable(email: string, ignoreSubUserId?: string) {
  const [user, subUser, admin, collaborator, attendant, associate] =
    await Promise.all([
      prismaClient.user.findFirst({ where: { email } }),
      prismaClient.subUser.findFirst({ where: { email } }),
      prismaClient.admin.findFirst({ where: { email } }),
      prismaClient.collaborator.findFirst({ where: { email } }),
      prismaClient.attendant.findFirst({ where: { email } }),
      prismaClient.associate.findFirst({ where: { email } }),
    ]);

  if (
    user ||
    admin ||
    collaborator ||
    attendant ||
    associate ||
    (subUser && subUser.id !== ignoreSubUserId)
  ) {
    throw new Error("Email já está sendo utilizado por outro usuário.");
  }
}

export {
  PERMISSION_KEYS,
  toBool,
  extractPermissionsFromBody,
  attachPhotoUrl,
  assertEmailAvailable,
};
