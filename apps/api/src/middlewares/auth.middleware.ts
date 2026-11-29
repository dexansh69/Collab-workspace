
import type { Request, Response, NextFunction } from "express";
import client from "../config/redis";

export const authMiddleware = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const sessionId = req.cookies?.sessionId;

    if (!sessionId) {
      return res.status(401).json({
        message: "Login again",
      });
    }

    const userId = await client.get(`session:${sessionId}`);

    if (!userId) {
      return res.status(401).json({
        message: "Session expired or invalid",
      });
    }

    (req as any).userId = userId;

    next();
  } catch (error) {
    console.error(error);
    return res.status(500).json({
      message: "Internal server error",
    });
  }
};
