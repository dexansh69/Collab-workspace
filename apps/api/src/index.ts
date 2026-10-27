import express from "express";
import { prisma } from "@collab/db";

const app = express();
app.get("/health", async (_req, res) => {
  const users = await prisma.user.count();
  res.json({ ok: true, users });
});
app.listen(4000, () => console.log("api on :4000"));
