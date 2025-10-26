import { Server, Socket } from "socket.io";
import { Message } from "../models/message.model.js";
import {
  Conversation,
  type IConversation,
} from "../models/conversation.model.js";
import mongoose from "mongoose";

interface SendMessagePayload {
  senderId: string;
  recieverId: string;
  message: string;
}

const onlineUsers = new Map<string, string>()

export function chatSocket(io: Server, socket: Socket) {
  console.log("User connected:", socket.id);

  socket.on("join", (userId: string) => {
    socket.join(userId);
    onlineUsers.set(userId, socket.id)
    console.log(`${userId} joined their personal room`);
    io.emit("onlineUsers", Array.from(onlineUsers.keys()))
  });

  socket.on("userTyping", (data: { userId: string; isTyping: boolean }) => {
    io.emit("userTyping", data);
    console.log('here', data)
  });

  socket.on("sendMessage", async (data: SendMessagePayload) => {
    const { senderId, recieverId, message } = data;

    try {
      let conversation: IConversation | null = await Conversation.findOne({
        participants: { $all: [senderId, recieverId] },
      });

      if (!conversation) {
        conversation = await Conversation.create({
          participants: [senderId, recieverId],
        });
      }

      const newMessage = await Message.create({
        conversationId: conversation._id,
        sender: senderId,
        reciever: recieverId,
        message,
      });

      conversation.lastMessage = newMessage._id as mongoose.Types.ObjectId;
      await conversation.save();

      await newMessage.populate({
        path: "sender",
        select: "_id name profilePicture",
      });

      io.to(recieverId).emit("recieveMessage", newMessage);
      io.to(senderId).emit("messageSent", newMessage);
    } catch (error) {
      console.error("Error in sendMessage", error);
      socket.emit("error", "Message could not be sent");
    }
  });

  socket.on("disconnect", () => {
    console.log("User disconnected", socket.id);
    for (const [userId, socketId] of onlineUsers.entries()) {
        if (socket.id == socketId) {
            onlineUsers.delete(userId);
        }
    }
    io.emit("onlineUsers", Array.from(onlineUsers.keys()))
  });
}
