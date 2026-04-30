import { templateRepository } from "../repositories/templateRepository";
import { extractTemplateVariables, renderTemplate } from "../utils/template";
import { HttpError } from "../utils/http";

function serialize(template: Awaited<ReturnType<typeof templateRepository.create>>) {
  return {
    id: template.id,
    name: template.name,
    subject: template.subject,
    body: template.body,
    variables: template.variables ?? [],
    is_active: template.isActive,
    created_at: template.createdAt,
    updated_at: template.updatedAt,
  };
}

export const templateService = {
  async create(userId: string, input: { name: string; subject: string; body: string }) {
    const variables = extractTemplateVariables(`${input.subject} ${input.body}`);
    const template = await templateRepository.create({ ...input, userId, variables });
    return serialize(template);
  },

  async list(userId: string, page: number, pageSize: number) {
    const [templates, total] = await templateRepository.list(userId, page, pageSize);
    return { templates: templates.map(serialize), total, page, page_size: pageSize };
  },

  async get(userId: string, id: string) {
    const template = await templateRepository.findOwned(userId, id);
    if (!template) throw new HttpError(404, "Template not found");
    return serialize(template);
  },

  async update(userId: string, id: string, input: { name?: string; subject?: string; body?: string }) {
    const existing = await templateRepository.findOwned(userId, id);
    if (!existing) throw new HttpError(404, "Template not found");
    const subject = input.subject ?? existing.subject;
    const body = input.body ?? existing.body;
    const updated = await templateRepository.update(id, {
      ...input,
      variables: extractTemplateVariables(`${subject} ${body}`),
    });
    return serialize(updated);
  },

  async delete(userId: string, id: string) {
    const existing = await templateRepository.findOwned(userId, id);
    if (!existing) throw new HttpError(404, "Template not found");
    await templateRepository.softDelete(id);
    return { success: true };
  },

  async preview(userId: string, id: string, variables: Record<string, string>) {
    const template = await templateRepository.findOwned(userId, id);
    if (!template) throw new HttpError(404, "Template not found");
    return {
      subject: renderTemplate(template.subject, variables),
      body: renderTemplate(template.body, variables),
      variables: template.variables ?? [],
    };
  },
};
