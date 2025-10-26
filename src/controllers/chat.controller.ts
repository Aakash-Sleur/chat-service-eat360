import type { Context } from "hono";
import { Conversation } from "../models/conversation.model.js";
import { Message } from "../models/message.model.js";
import mongoose from "mongoose";

export async function findConversations(c: Context) {
  const user = c.get("user");

  try {
    // Ensure userId is a valid ObjectId (important for aggregate lookups)
    const userId = new mongoose.Types.ObjectId(user.userId);

    const conversations = await Conversation.aggregate([
      {
        $match: {
          participants: { $in: [userId] },
        },
      },
      {
        $lookup: {
          from: "users",
          localField: "participants",
          foreignField: "_id",
          as: "participantDetails",
        },
      },
      {
        $addFields: {
          otherUser: {
            $filter: {
              input: "$participantDetails",
              as: "p",
              cond: { $ne: ["$$p._id", userId] }, // comparing ObjectIds properly
            },
          },
        },
      },
      {
        $project: {
          _id: 1,
          lastMessage: 1,
          updatedAt: 1,
          otherUser: {
            _id: 1,
            name: 1,
            profilePicture: 1,
          },
        },
      },
      {
        $sort: { updatedAt: -1 }, // newest conversations first
      },
    ]);

    return c.json(
      {
        message: "Conversations fetched successfully",
        conversations,
      },
      200
    );
  } catch (error: any) {
    console.error("Error fetching conversations:", error);
    return c.json(
      { message: "Internal Server Error", error: error.message },
      500
    );
  }
}

export async function getConversation(c: Context) {
  try {
    const user = c.get("user"); // logged-in user
    const userId = new mongoose.Types.ObjectId(user.userId);
    
    const otherUserId = c.req.query("otherUserId");
    if (!otherUserId) {
      return c.json({ message: "otherUserId is required" }, 400);
    }
    
    const otherId = new mongoose.Types.ObjectId(otherUserId);
    console.log(userId, otherId, "<---- user")

    // Find conversation between these two users
    let conversation = await Conversation.findOne({
      participants: { $all: [userId, otherId] },
    })
      .populate({
        path: "participants",
        select: "_id name profilePicture",
      })
      .populate({
        path: "lastMessage",
        select: "message createdAt sender",
        populate: {
          path: "sender",
          select: "_id name profilePicture",
        },
      })
      .lean(); // Return plain JS object for easier manipulation

      console.log(conversation)

    // If conversation does not exist, create one
    if (!conversation) {
      const newConversation = await Conversation.create({
        participants: [userId, otherId],
      });

      conversation = await newConversation.populate({
        path: "participants",
        select: "_id name profilePicture",
      });
    }

    // Fetch messages for this conversation
    const messages = await Message.find({ conversationId: conversation._id })
      .populate({
        path: "sender",
        select: "_id name profilePicture",
      })
      .sort({ createdAt: 1 })
      .lean();

      const otheruser = (conversation.participants as any[]).find((participant: any) => participant?._id?.toString() === otherId.toString());
      const currentUser = (conversation.participants as any[]).find((participant: any) => participant?._id?.toString() === userId.toString());

    return c.json(
      {
        message: "Conversation fetched successfully",
        conversation: {
          ...conversation,
          participants: {
            currentUser,
            otherUser: otheruser,
          },
          messages,
        },
      },
      200
    );
  } catch (error: any) {
    console.error("Error fetching conversation:", error);
    return c.json(
      { message: "Internal Server Error", error: error.message },
      500
    );
  }
}
