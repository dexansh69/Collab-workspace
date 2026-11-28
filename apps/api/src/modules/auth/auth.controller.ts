import { LoginSchema } from "./auth.types";
import { SignupSchema } from "./auth.types";
import client from "../../config/redis";
import { sendOtpEmail } from "./auth.service";
import bcrypt from "bcrypt"
import { prisma } from "@collab/db";
import { randomInt } from "node:crypto";
// login controller
export const loginController = async (req: any, res: any) => {
  try {
    const { email, password } = req.body;
    const parsedData = LoginSchema.parse({ email, password });
    if (!parsedData) {
      return res.status(400).json({ message: "Invalid input" });
    }

    // Proceed with login logic using parsedData
    res.status(200).json({ message: "Login successful", data: parsedData });
  } catch (error: unknown) {
    res.status(400).json({ message: "Invalid input", error: error instanceof Error ? error.message : "Unknown error" });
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
    await client.expire(`email:${trimmed_mail}`, 300);
    // the otp stuff starts here
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otp_hashed = await bcrypt.hash(otp, 12);
    await client.set(`otp:${trimmed_mail}`, otp_hashed, { EX: 300 })
    // sending the OTP to the user 
    try {
      const response = await sendOtpEmail(trimmed_mail, otp);
      if (response.accepted.length) {
        console.log("email sent");
        return res.status(200).json({
          message:"email sent successfully"
        })
      } else {
        return res.status(404).json({
          message:"email not found"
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
  const user_details=await client.hGetAll(`email:${trimmed_mail}`);
  const { username, password } = user_details;
  const otp = await client.get(`otp:${trimmed_mail}`);

  if (!otp) {
    throw new Error("try to resend otp")
  }
  try {
    // basically I am verifying the otp here 
    const check_otp_valid =await bcrypt.compare(otp_from_user,otp);
    if (!check_otp_valid) {
      return res.status(404).json({
        message: "WRONG OTP"
      })
    }
    const user_db = await prisma.user.create({
      data:{
        username:username,
        email:trimmed_mail,
        passwordHash:password
    }
  })
  
  // deleting the keys after extracting the data to not overflow the redis server 
    await client.del(`email:${trimmed_mail}`)
    await client.del(`otp:${trimmed_mail}`)
  return res.status(200).json({
    message : " verification successful and User created"
  })
  

  } catch (err) {
    console.error("OTP verification error:", err);
  return res.status(500).json({
    message: "Verification failed"
  });
  }


}

// this is the resend controllers that will be used to resend any otp 
export const resendOtp=async(req:any,res:any)=>{
  const {email}=req.body;
  const trimmed_mail=email.trim().toLowerCase();
  const user_details_resend= await client.hGetAll(`email${trimmed_mail}`);
  if(!user_details_resend.email){
    throw new Error("User not found")
  }
  const otp = randomInt(100000, 1000000).toString();
  try {
      const response = await sendOtpEmail(trimmed_mail, otp);
      if (response.accepted.length) {
        console.log("email sent");
        const otp_hashed = await bcrypt.hash(otp, 12);
        await client.set(`otp:${trimmed_mail}`, otp_hashed, { EX: 60 })
      } else {
        console.log("email not sent");
      }
    } catch (err: unknown) {
      res.status(500).json({
        message: "email not sent"
      })
    }
    return res.status(200).jsohn({
      message: "otp sent successfully"
    })
  }