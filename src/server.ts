import { app } from "./app";
import { prisma } from "./db";

const port = Number(process.env.PORT ?? 8000);

const server = app.listen(port, () => {
  console.log(`Lead Contact backend listening on ${port}`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`Received ${signal}, shutting down...`);
  await prisma.$disconnect();
  server.close(() => process.exit(0));
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
