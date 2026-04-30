export function extractTemplateVariables(input: string): string[] {
  const variables = new Set<string>();
  const regex = /\{\{(\w+)\}\}/g;
  let match = regex.exec(input);
  while (match) {
    variables.add(match[1]);
    match = regex.exec(input);
  }
  return Array.from(variables);
}

export function renderTemplate(input: string, values: Record<string, unknown>): string {
  return input.replace(/\{\{(\w+)\}\}/g, (_match, key: string) => {
    const value = values[key];
    return value === null || value === undefined ? "" : String(value);
  });
}

export function contactTemplateValues(contact: {
  name?: string | null;
  email?: string | null;
  company?: string | null;
  title?: string | null;
  phone?: string | null;
  customFields?: unknown;
}): Record<string, unknown> {
  const custom =
    typeof contact.customFields === "object" && contact.customFields !== null && !Array.isArray(contact.customFields)
      ? (contact.customFields as Record<string, unknown>)
      : {};
  return {
    ...custom,
    name: contact.name ?? "",
    email: contact.email ?? "",
    company: contact.company ?? "",
    title: contact.title ?? "",
    phone: contact.phone ?? "",
  };
}
