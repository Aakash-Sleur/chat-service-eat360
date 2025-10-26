import { Hono } from "hono";
import { findConversations, getConversation } from "../controllers/chat.controller.js";
import { auth } from "../middleware/auth.js";

const chatRoutes = new Hono();

chatRoutes.get("/chats", auth, (c) => findConversations(c));
chatRoutes.get("/chat", auth, (c) => getConversation(c));

export { chatRoutes };