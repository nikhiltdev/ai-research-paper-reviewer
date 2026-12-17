import express from "express"
import mongoose from "mongoose"
import authRouter from "./routes/user.routes.js"
import cors from "cors"
import cookieParser from "cookie-parser"
import documentRouter from "./routes/documetn.routes.js"
import reviewRouter from "./routes/review.routes.js"
import helmet from "helmet"
import { rateLimit } from "express-rate-limit"
import {
    errorHandler,
    notFoundHandler,
} from "./middleware/error.middleware.js"

const app = express()
const trustProxyHops = Number(process.env.TRUST_PROXY_HOPS || 0)
if (Number.isInteger(trustProxyHops) && trustProxyHops > 0) {
    app.set("trust proxy", trustProxyHops)
}

const configuredOrigins = (process.env.FRONTEND_ORIGINS || "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
const allowedOrigins = new Set(configuredOrigins)
if (process.env.NODE_ENV !== "production") {
    allowedOrigins.add("http://localhost:5173")
} else {
    allowedOrigins.add("https://paperinsight-ai.vercel.app")
}

app.use(helmet())
app.use(cors({
    origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
            return callback(null, true)
        }

        return callback(new Error("CORS origin is not allowed"))
    },
    credentials:true,
}))

app.use(express.json({ limit: "32kb" }))
app.use(express.urlencoded({ extended: true, limit: "32kb" }));
app.use(cookieParser())
app.use((req, res, next) => {
    const origin = req.get("origin")
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
        if (process.env.NODE_ENV === "production" && !origin) {
            return res.status(403).json({
                success: false,
                message: "A valid request origin is required.",
            })
        }

        if (origin && !allowedOrigins.has(origin)) {
            return res.status(403).json({
                success: false,
                message: "Origin is not allowed.",
            })
        }
    }

    return next()
})

function createRateLimiter(windowMs, limit, message) {
    return rateLimit({
        windowMs,
        limit,
        standardHeaders: "draft-8",
        legacyHeaders: false,
        handler(_req, res) {
            res.status(429).json({ success: false, message })
        },
    })
}

app.use("/api/auth", createRateLimiter(15 * 60 * 1000, 30, "Too many authentication requests. Try again later."), authRouter)
app.use("/api/upload", createRateLimiter(60 * 60 * 1000, 20, "Upload limit reached. Try again later."))
app.use("/api", documentRouter)
app.use("/api/review", createRateLimiter(10 * 60 * 1000, 10, "Review generation limit reached. Try again later."), reviewRouter)


app.get("/health" , (req , res )=>{
    const databaseReady = mongoose.connection.readyState === 1;
    return res.status(databaseReady ? 200 : 503).json({
        success: databaseReady,
        message: databaseReady ? "Service is healthy" : "Database unavailable",
    })
})

app.use(notFoundHandler)
app.use(errorHandler)

export default app