import express from "express";
import isAuth from "../middlewares/isAuth.js";
import { CreatNewChat, getAllChat, getMsgByChat, sendMsg } from "../controllers/chat.js";
import { uplod } from "../middlewares/multer.js";


const router = express.Router();
router.post("/chat/new", isAuth, CreatNewChat)
router.get("/chat/all", isAuth, getAllChat)
router.post("/message", isAuth, uplod.single("image"), sendMsg)
router.get("/message/:chatId", isAuth, getMsgByChat)

export default router