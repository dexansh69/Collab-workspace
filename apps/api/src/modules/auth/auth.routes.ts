import { Router } from "express";
import {
  signupController,
  loginController,
  verificationUser,
  resendOtp,
} from "./auth.controller";

const router = Router();

router.post("/signup", signupController);
router.post("/login", loginController);
router.post("/verify-otp", verificationUser);
router.post("/resend-otp", resendOtp);

export default router;