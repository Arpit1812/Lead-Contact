"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.templateService = void 0;
const templateRepository_1 = require("../repositories/templateRepository");
const template_1 = require("../utils/template");
const http_1 = require("../utils/http");
function serialize(template) {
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
exports.templateService = {
    async create(userId, input) {
        const variables = (0, template_1.extractTemplateVariables)(`${input.subject} ${input.body}`);
        const template = await templateRepository_1.templateRepository.create({ ...input, userId, variables });
        return serialize(template);
    },
    async list(userId, page, pageSize) {
        const [templates, total] = await templateRepository_1.templateRepository.list(userId, page, pageSize);
        return { templates: templates.map(serialize), total, page, page_size: pageSize };
    },
    async get(userId, id) {
        const template = await templateRepository_1.templateRepository.findOwned(userId, id);
        if (!template)
            throw new http_1.HttpError(404, "Template not found");
        return serialize(template);
    },
    async update(userId, id, input) {
        const existing = await templateRepository_1.templateRepository.findOwned(userId, id);
        if (!existing)
            throw new http_1.HttpError(404, "Template not found");
        const subject = input.subject ?? existing.subject;
        const body = input.body ?? existing.body;
        const updated = await templateRepository_1.templateRepository.update(id, {
            ...input,
            variables: (0, template_1.extractTemplateVariables)(`${subject} ${body}`),
        });
        return serialize(updated);
    },
    async delete(userId, id) {
        const existing = await templateRepository_1.templateRepository.findOwned(userId, id);
        if (!existing)
            throw new http_1.HttpError(404, "Template not found");
        await templateRepository_1.templateRepository.softDelete(id);
        return { success: true };
    },
    async preview(userId, id, variables) {
        const template = await templateRepository_1.templateRepository.findOwned(userId, id);
        if (!template)
            throw new http_1.HttpError(404, "Template not found");
        return {
            subject: (0, template_1.renderTemplate)(template.subject, variables),
            body: (0, template_1.renderTemplate)(template.body, variables),
            variables: template.variables ?? [],
        };
    },
};
