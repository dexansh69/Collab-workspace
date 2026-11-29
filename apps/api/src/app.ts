import express from "express";
import cors from "cors";
import { prisma } from "@collab/db";
import authRoutes from "./modules/auth/auth.routes";
import cookieParser from "cookie-parser";
const app = express();

app.use(express.json());
app.use(cors());
app.use(cookieParser());
app.get("/health", async (_req, res) => {
  const users = await prisma.user.count();
  res.json({ ok: true, users });
});
app.get("/test-users", async (_req, res) => {
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      username: true,
      emailVerifiedAt: true,
    },
  });

  res.json(users);
});
app.get("/db-info", async (_req, res) => {
  const info = await prisma.$queryRaw`
    SELECT
      current_database() AS database,
      current_schema() AS schema,
      current_user AS db_user
  `;

  res.json(info);
});
app.use("/api/auth", authRoutes);

export default app;