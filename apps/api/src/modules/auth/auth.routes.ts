import { Router } from "express";
import {
  signupController,
  loginController,
  verificationUser,
  resendOtp,
} from "./auth.controller";
import { getMeController } from "./auth.controller";
import { authMiddleware } from "../../middlewares/auth.middleware";
import { logoutController } from "./auth.controller";
const router = Router();

router.post("/signup", signupController);
router.post("/login", loginController);
router.post("/verify-otp", verificationUser);
router.post("/resend-otp", resendOtp);
router.get("/me", authMiddleware, getMeController);
export default router;