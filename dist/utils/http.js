"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpError = void 0;
exports.sendError = sendError;
class HttpError extends Error {
    status;
    code;
    constructor(status, message, code) {
        super(message);
        this.status = status;
        this.code = code;
    }
}
exports.HttpError = HttpError;
function sendError(res, error) {
    if (error instanceof HttpError) {
        const body = { detail: error.message };
        if (error.code)
            body.code = error.code;
        res.status(error.status).json(body);
        return;
    }
    throw error;
}
