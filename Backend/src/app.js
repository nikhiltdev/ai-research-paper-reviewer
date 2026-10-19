import express from "express"
import authRouter from "./routes/user.routes.js"
import cookieParser from "cookie-parser"
import { connectionDB } from "./config/db.js"
import documentRouter from "./routes/documetn.routes.js"
import reviewRouter from "./routes/review.routes.js"

const app = express()


app.use(express.json())
app.use(cookieParser())

connectionDB()

app.use("/api/auth" , authRouter)
app.use("/api" , documentRouter)
app.use("/api" , reviewRouter)


app.get("/health" , (req , res )=>{
    res.status(200).json({message:"health check"})
})

export default app