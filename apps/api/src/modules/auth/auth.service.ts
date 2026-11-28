import nodemailer from "nodemailer";

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: process.env.SMTP_SECURE === "true",

  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

export async function sendOtpEmail(
  email: string,
  otp: string
) {
  const info = await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to: email,
    subject: "Verify your Collab Workspace account",

    html: `
      <div>
        <h2>Welcome to Collab Workspace!</h2>
        <p>Your verification OTP is:</p>
        <h1>${otp}</h1>
        <p>This OTP expires in 60 seconds.</p>
        <p>If you did not request this, ignore this email.</p>
      </div>
    `,
  });

  return info;
}