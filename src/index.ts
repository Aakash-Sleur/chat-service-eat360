import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { Server } from "socket.io";
import mongoose from "mongoose";
import "dotenv/config";

// Ensure schemas are registered before any population/aggregation
import "./models/user.model.js";
import "./models/message.model.js";
import "./models/conversation.model.js";

import { chatSocket } from "./sockets/chatSocket.js";
import { chatRoutes } from "./routes/chat.routes.js";

// Initialize Hono app
const app = new Hono();

// Middlewares
app.use("*", cors());

// Routes
app.get("/", (c) => c.text("🚀 Chat Service Running"));
app.route("/", chatRoutes);

// MongoDB connection
mongoose
  .connect(process.env.MONGODB_URI || "")
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

// Start Hono HTTP server
const port = Number(process.env.PORT) || 3000;

const server = serve(
  {
    fetch: app.fetch,
    port,
  },
  (info) => {
    console.log(`🚀 Server running at: http://${info.address}:${info.port}`);
  }
);

// Attach Socket.IO to same server
const io = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL,
    methods: ["GET", "POST"],
  },
  path: "/ws", // optional, for custom websocket path
});

// Socket.IO events
io.on("connect", (socket) => {
  console.log("✅ Client connected:", socket.id);
  chatSocket(io, socket); // your custom socket logic
});

io.on("error", (err) => {
  console.error("❌ Socket.IO error:", err);
});

// Optional — heartbeat event (just for testing)
setInterval(() => {
  io.emit("heartbeat", { msg: "💓 server alive" });
}, 5000);
