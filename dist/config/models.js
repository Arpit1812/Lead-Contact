"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.models = void 0;
const google_1 = require("@ai-sdk/google");
const env_1 = require("./env");
const google = (0, google_1.createGoogleGenerativeAI)({
    apiKey: env_1.env.googleGenerativeAiApiKey,
});
exports.models = {
    chat: google("gemini-2.5-flash-lite"),
    reply: google("gemini-2.5-flash-lite"),
};
