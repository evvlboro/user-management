import nodemailer from 'nodemailer';

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: process.env.SMTP_SECURE === 'true',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASSWORD,
  },
});

export async function sendVerificationEmail(
  email: string,
  token: string,
): Promise<void> {
  const appUrl = process.env.APP_URL;

  if (!appUrl) {
    throw new Error('APP_URL is not configured');
  }

  const verificationUrl = `${appUrl}/api/auth/verify?token=${token}`;

  await transporter.sendMail({
    from: process.env.SMTP_USER,
    to: email,
    subject: 'Подтверждение электронной почты',
    text: `Для подтверждения email перейдите по ссылке: ${verificationUrl}`,
    html: `
            <h2>Подтверждение электронной почты</h2>
            <p>Чтобы активировать аккаунт, перейдите по ссылке:</p>
            <a href="${verificationUrl}">Подтвердить email</a>
        `,
  });
}
