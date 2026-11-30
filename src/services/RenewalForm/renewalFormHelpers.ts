function toBool(value: any): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value === 1;
  if (typeof value === "string") {
    const norm = value.trim().toLowerCase();
    return norm === "true" || norm === "1";
  }
  return false;
}

function safeJsonParse(value: any, fallback: any[] = []): any[] {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string" || !value.trim()) return fallback;
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

function serializeRenewalForm(record: any) {
  if (!record) return null;
  return {
    ...record,
    new_functions: safeJsonParse(record.new_functions, []),
    current_staff: safeJsonParse(record.current_staff, []),
  };
}

export { toBool, safeJsonParse, serializeRenewalForm };
