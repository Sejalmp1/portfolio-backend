
import express from "express";
import cors from "cors";
import rateLimit from "express-rate-limit";
import dotenv from "dotenv";

dotenv.config();

const app = express();
app.set("trust proxy", 1);

const PORT = process.env.PORT || 3000;

app.use(cors({
    origin: "https://sejalmp1.github.io",
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type"]
}));

app.use(express.json({ limit: "20kb" }));

// Check environment variables
const requiredVariables = [
    "RESEND_API_KEY",
    "RECIPIENT_EMAIL"
];

for (const variable of requiredVariables) {
    if (!process.env[variable]) {
        console.error(`Missing environment variable: ${variable}`);
        process.exit(1);
    }
}

console.log("Email API configuration loaded.");
console.log("RESEND_API_KEY exists:", !!process.env.RESEND_API_KEY);
console.log("RECIPIENT_EMAIL exists:", !!process.env.RECIPIENT_EMAIL);

// Rate limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    message: {
        error: "Too many messages. Please try again later."
    }
});

// Health check
app.get("/", (req, res) => {
    res.json({
        success: true,
        message: "Portfolio backend is running."
    });
});

// Contact form
app.post("/contact", limiter, async (req, res) => {

    const { name, email, message } = req.body || {};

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

        const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${process.env.RESEND_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                from: "Portfolio Contact <onboarding@resend.dev>",
                to: [process.env.RECIPIENT_EMAIL],
                reply_to: email.trim(),
                subject: `New portfolio message from ${name.trim()}`,
                text: `Name: ${name.trim()}

Email: ${email.trim()}

Message:
${message.trim()}`
            })
        });

        const result = await response.json();

        if (!response.ok) {
            console.error("RESEND API ERROR:", result);

            return res.status(500).json({
                error: "Email could not be sent. Please try again later."
            });
        }

        console.log("Contact email sent successfully.");
        console.log("Resend email ID:", result.id);

        return res.status(200).json({
            success: true,
            message: "Your message has been sent successfully!"
        });

    } catch (error) {
        console.error("EMAIL API ERROR:", error.message);

        return res.status(500).json({
            error: "Message could not be sent. Please try again later."
        });
    }
});

app.listen(PORT, () => {
    console.log(`Portfolio backend running on port ${PORT}`);
});
