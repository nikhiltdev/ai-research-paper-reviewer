import express from "express"
import { authMiddleware } from "../middleware/auth.middleware.js"
import { registerController , loginController , getmeController} from "../controller/user.controller.js"
const authRouter = express.Router()

authRouter.post("/register" , registerController)

authRouter.post("/login" , loginController)

authRouter.get("/getme" , authMiddleware ,getmeController)

export default authRouter