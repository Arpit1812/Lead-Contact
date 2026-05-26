"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.personalizeText = personalizeText;
function personalizeText(text, contact) {
    let result = text;
    result = result.replace(/\{\{name\}\}/gi, contact.name || contact.email.split("@")[0]);
    result = result.replace(/\{\{email\}\}/gi, contact.email);
    result = result.replace(/\{\{company\}\}/gi, contact.company || "");
    result = result.replace(/\{\{title\}\}/gi, contact.title || "");
    result = result.replace(/\{\{phone\}\}/gi, contact.phone || "");
    const customFields = (contact.custom_fields ?? contact.customFields ?? {});
    for (const [key, value] of Object.entries(customFields)) {
        result = result.replace(new RegExp(`\\{\\{${key}\\}\\}`, "gi"), String(value ?? ""));
    }
    result = result.replace(/\{\{[^}]+\}\}/g, "");
    return result;
}
