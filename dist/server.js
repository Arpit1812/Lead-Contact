"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app");
const db_1 = require("./db");
const port = Number(process.env.PORT ?? 8000);
const server = app_1.app.listen(port, () => {
    console.log(`Lead Contact backend listening on ${port}`);
});
async function shutdown(signal) {
    console.log(`Received ${signal}, shutting down...`);
    await db_1.prisma.$disconnect();
    server.close(() => process.exit(0));
}
process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
