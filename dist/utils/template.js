"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.extractTemplateVariables = extractTemplateVariables;
exports.renderTemplate = renderTemplate;
exports.contactTemplateValues = contactTemplateValues;
function extractTemplateVariables(input) {
    const variables = new Set();
    const regex = /\{\{(\w+)\}\}/g;
    let match = regex.exec(input);
    while (match) {
        variables.add(match[1]);
        match = regex.exec(input);
    }
    return Array.from(variables);
}
function renderTemplate(input, values) {
    return input.replace(/\{\{(\w+)\}\}/g, (_match, key) => {
        const value = values[key];
        return value === null || value === undefined ? "" : String(value);
    });
}
function contactTemplateValues(contact) {
    const custom = typeof contact.customFields === "object" && contact.customFields !== null && !Array.isArray(contact.customFields)
        ? contact.customFields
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
