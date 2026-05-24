interface ContactFields {
  email: string;
  name?: string | null;
  company?: string | null;
  title?: string | null;
  phone?: string | null;
  customFields?: Record<string, unknown> | null;
  custom_fields?: Record<string, unknown> | null;
}

export function personalizeText(text: string, contact: ContactFields): string {
  let result = text;
  result = result.replace(/\{\{name\}\}/gi, contact.name || contact.email.split("@")[0]);
  result = result.replace(/\{\{email\}\}/gi, contact.email);
  result = result.replace(/\{\{company\}\}/gi, contact.company || "");
  result = result.replace(/\{\{title\}\}/gi, contact.title || "");
  result = result.replace(/\{\{phone\}\}/gi, contact.phone || "");
  const customFields = (contact.custom_fields ?? contact.customFields ?? {}) as Record<string, unknown>;
  for (const [key, value] of Object.entries(customFields)) {
    result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, "gi"), String(value ?? ""));
  }
  result = result.replace(/\{\{[^}]+\}\}/g, "");
  return result;
}
