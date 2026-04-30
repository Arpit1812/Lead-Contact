"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpError = void 0;
exports.sendError = sendError;
class HttpError extends Error {
    status;
    constructor(status, message) {
        super(message);
        this.status = status;
    }
}
exports.HttpError = HttpError;
function sendError(res, error) {
    if (error instanceof HttpError) {
        res.status(error.status).json({ detail: error.message });
        return;
    }
    throw error;
}
