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

app.use("/api/auth", authRoutes);

export default app;