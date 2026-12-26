
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.set("trust proxy", 1);

app.use(cors({
    origin: process.env.FRONTEND_ORIGIN
}));

app.use(express.json({ limit: "20kb" }));

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: { error: "Too many messages. Try again later." }
});

const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: false,
    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    }
});

app.post("/contact", limiter, async (req, res) => {
    const { name, email, message } = req.body;

    if (
        typeof name !== "string" ||
        typeof email !== "string" ||
        typeof message !== "string" ||
        !name.trim() ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        !message.trim() ||
        message.length > 5000 ||
        name.length > 200 ||
        email.length > 254
    ) {
        return res.status(400).json({
            error: "Please enter valid details."
        });
    }

    try {
        await transporter.sendMail({
            from: process.env.SMTP_USER,
            to: process.env.RECIPIENT_EMAIL,
            replyTo: email,
            subject: "New portfolio message from " + name,
            text: `Name: ${name}
Email: ${email}

Message:
${message}`
        });

        res.json({ success: true });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Message could not be sent."
        });
    }
});

app.listen(process.env.PORT || 3000);
