import { LoginSchema } from "./auth.types";
import { SignupSchema } from "./auth.types";
import client from "../../config/redis";
import { sendOtpEmail } from "./auth.service";
import bcrypt from "bcrypt"
import { prisma } from "@collab/db";
import { randomInt } from "node:crypto";
import { randomBytes } from "node:crypto";
import { Request,Response } from "express";
import cookieParser from "cookie-parser";
// login controller
export const loginController = async (req: any, res: any) => {
  try {
    const { email, password } = req.body;
    const parsedData = LoginSchema.safeParse({ email, password });
    if (!parsedData.success) {
      return res.status(400).json({ message: "Invalid input" });
    }
    const trimmed_mail = email.trim().toLowerCase();
    const userFound = await prisma.user.findUnique({
      where: {
        email: trimmed_mail
      }
    });
    if (!userFound) {
      return res.status(401).json({
        message: " User not Found"
      })
    }
    // this is the password verification
    const passCheck = await bcrypt.compare(password, userFound.passwordHash);
    if (!passCheck) {
      return res.status(401).json({
        message: "Password is wrong"
      })
    }
    // Generate a unique session ID
const sessionId = randomBytes(32).toString("hex");

// Store session in Redis for 7 days
await client.set(
  `session:${sessionId}`,
  userFound.id,
  { EX: 7 * 24 * 60 * 60 }
);
// setiing the cookie
res.cookie("sessionId", sessionId, {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax",
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: "/",
});

    // Proceed with login logic using parsedData
    res.status(200).json({ message: "Login successful"});
  } catch (error: unknown) {
    res.status(500).json({
      message: " Internal server error"
    });
  }
};
// signup controller

export const signupController = async (req: any, res: any) => {
  try {
    const { email, username, password, confirmPassword } = req.body;
    const parsedData = SignupSchema.parse({ email, username, password, confirmPassword });
    if (!parsedData) {
      return res.status(400).json({ message: "Invalid input" });
    }
    // trimming the email for correct inputs
    const trimmed_mail = email.trim().toLowerCase();
    // hashing the password
    const password_hashed = await bcrypt.hash(password, 12);
    // generating OTP

    // Storing user data in Redis not with otp
    const user = await client.hSet(`email:${trimmed_mail}`, {
      email: trimmed_mail,
      username: username,
      password: password_hashed
    })
    // setting the expiry key for the user data
    await client.expire(`email:${trimmed_mail}`, 900);
    // the otp stuff starts here
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpHashed = await bcrypt.hash(otp, 12);
    await client.set(`otp:${trimmed_mail}`, otpHashed, { EX: 300 })
    // sending the OTP to the user 
    try {
      const response = await sendOtpEmail(trimmed_mail, otp);
      if (response.accepted.length) {
        console.log("email sent");
        return res.status(200).json({
          message: "email sent successfully"
        })
      } else {
        return res.status(404).json({
          message: "email not found"
        })

      }
    } catch (err: unknown) {
      return res.status(500).json({
        message: err
      })
    }
    // hashing the otp and storing it to the redis client


  } catch (error: unknown) {
    res.status(400).json({ message: "Invalid input", error: error instanceof Error ? error.message : "Unknown error" });
  }
};
export const verificationUser = async (req: any, res: any) => {
  const { email, otp_from_user } = req.body;
  const trimmed_mail = email.trim().toLowerCase();
  const user_details = await client.hGetAll(`email:${trimmed_mail}`);
  console.log(await client.type(`email:${trimmed_mail}`));
  const { username, password } = user_details;
  const otp = await client.get(`otp:${trimmed_mail}`);
  console.log(await client.type(`otp:${trimmed_mail}`));
  if (!otp) {
    throw new Error("try to resend otp")
  }
  const key = `otp_attempts:${trimmed_mail}`;

  console.log("Key type:", await client.type(key));
  console.log("Key value:", await client.get(key));
  const attempts = await client.incr(`otp_attempts:${trimmed_mail}`);
  if (attempts > 5) {
    await client.del(`otp:${trimmed_mail}`);
    return res.status(429).json({ message: "Too many attempts, resend OTP" });
  }
  try {
    // basically I am verifying the otp here 
    const check_otp_valid = await bcrypt.compare(otp_from_user, otp);
    if (!check_otp_valid) {
      return res.status(404).json({
        message: "WRONG OTP"
      })
    }
    const user_db = await prisma.user.create({
      data: {
        username: username,
        email: trimmed_mail,
        passwordHash: password
      }
    })

    // deleting the keys after extracting the data to not overflow the redis server 
    await client.del(`email:${trimmed_mail}`)
    await client.del(`otp:${trimmed_mail}`)
    return res.status(200).json({
      message: " verification successful and User created"
    })


  } catch (err: any) {
    console.error("OTP verification error:", err);
    if (err.code === 'P2002') {
      const targetField = err.meta?.target?.[0] || 'field';
      return res.status(409).json({
        message: `A record with this ${trimmed_mail} already exists,login.`,
      });
    }
    return res.status(500).json({
      message: "Verification failed"
    });
  }


}

// this is the resend controllers that will be used to resend any otp 
export const resendOtp = async (req: any, res: any) => {
  const { email } = req.body;
  const trimmed_mail = email.trim().toLowerCase();
  const user_details_resend = await client.hGetAll(`email:${trimmed_mail}`);
  if (!user_details_resend.email) {
    throw new Error("User not found")
  }
  const otp = randomInt(100000, 1000000).toString();
  const cd = await client.set(`resend_cd:${trimmed_mail}`, "1", { EX: 60, NX: true });
  if (!cd) return res.status(429).json({ message: "Wait before resending" });

  const count = await client.incr(`resend_count:${trimmed_mail}`);
  if (count === 1) await client.expire(`resend_count:${trimmed_mail}`, 900);
  if (count > 5) return res.status(429).json({ message: "Too many resends" });
  try {
    const otp_hashed = await bcrypt.hash(otp, 12);
    const response = await sendOtpEmail(trimmed_mail, otp);
    if (response.accepted.length) {
      console.log("email sent");
      await client.set(`otp:${trimmed_mail}`, otp_hashed, { EX: 60 })
    } else {
      console.log("email not sent");
    }
  } catch (err: unknown) {
    res.status(500).json({
      message: "email not sent"
    })
  }
  return res.status(200).json({
    message: "otp sent successfully"
  })
}
export const getMeController = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).userId;

    const user = await prisma.user.findUnique({
      where: {
        id: userId,
      },
      select: {
        id: true,
        username: true,
        email: true,
        emailVerifiedAt: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json({
      message: "User details fetched successfully",
      user,
    });
  } catch (error) {
    console.error("Get me error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};

export const logoutController = async (req: Request, res: Response) => {
  try {
    const sessionId = req.cookies?.sessionId;

    if (!sessionId) {
      return res.status(401).json({
        message: "Already logged out",
      });
    }

    // Delete session from Redis
    await client.del(`session:${sessionId}`);

    // Clear browser cookie
    res.clearCookie("sessionId", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
    });

    return res.status(200).json({
      message: "Logout successful",
    });
  } catch (error) {
    console.error("Logout error:", error);

    return res.status(500).json({
      message: "Internal server error",
    });
  }
};
