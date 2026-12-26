
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import nodemailer from "nodemailer";
import dotenv from "dotenv";

dotenv.config();

// ==========================================
// APPLICATION SETUP
// ==========================================

const app = express();

app.set("trust proxy", 1);

const PORT = process.env.PORT || 3000;

app.use(cors({
    origin: "https://sejalmp1.github.io",
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type"]
}));

app.use(express.json({ limit: "20kb" }));


// ==========================================
// ENVIRONMENT CONFIGURATION CHECK
// ==========================================

const requiredVariables = [
    "SMTP_USER",
    "SMTP_PASS",
    "RECIPIENT_EMAIL"
];

for (const variable of requiredVariables) {
    if (!process.env[variable]) {
        console.error(`Missing environment variable: ${variable}`);
        process.exit(1);
    }
}

console.log("Environment configuration loaded.");
console.log("SMTP server: smtp.gmail.com");
console.log("SMTP port: 587");
console.log("SMTP_USER exists:", !!process.env.SMTP_USER);
console.log("SMTP_PASS exists:", !!process.env.SMTP_PASS);
console.log("RECIPIENT_EMAIL exists:", !!process.env.RECIPIENT_EMAIL);


// ==========================================
// GMAIL SMTP CONFIGURATION
// ==========================================

const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    requireTLS: true,

    auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS
    },

    connectionTimeout: 15000,
    greetingTimeout: 15000,
    socketTimeout: 20000
});


// ==========================================
// RATE LIMITING
// ==========================================

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: {
        error: "Too many messages. Please try again later."
    }
});


// ==========================================
// HEALTH CHECK
// ==========================================

app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Portfolio backend is running."
    });
});


// ==========================================
// CONTACT FORM API
// ==========================================

app.post("/contact", limiter, async (req, res) => {

    const { name, email, message } = req.body || {};

    // Validate visitor information

    if (
        typeof name !== "string" ||
        typeof email !== "string" ||
        typeof message !== "string" ||
        !name.trim() ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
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

        console.log("New contact form submission received.");

        await transporter.sendMail({

            from: {
                name: "Portfolio Contact Form",
                address: process.env.SMTP_USER
            },

            to: process.env.RECIPIENT_EMAIL,

            replyTo: email.trim(),

            subject: `New portfolio message from ${name.trim()}`,

            text: `
Name: ${name.trim()}

Email: ${email.trim()}

Message:
${message.trim()}
            `

        });

        console.log("Contact email sent successfully.");

        return res.status(200).json({
            success: true,
            message: "Your message has been sent successfully!"
        });

    } catch (error) {

        console.error("EMAIL SENDING ERROR:", {
            code: error.code,
            command: error.command,
            responseCode: error.responseCode,
            response: error.response
        });

        return res.status(500).json({
            error: "Message could not be sent. Please try again later."
        });
    }
});


// ==========================================
// START SERVER
// ==========================================

app.listen(PORT, () => {
    console.log(`Portfolio backend running on port ${PORT}`);
});
