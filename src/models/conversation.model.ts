import mongoose, { Schema, Document } from "mongoose";
import type { IUser } from "./user.model.js";

export interface IConversation extends Document {
  participants: IUser["_id"][];
  lastMessage?: mongoose.Types.ObjectId;
  updatedAt: Date;
  createdAt: Date;
}

const conversationSchema = new Schema<IConversation>(
  {
    participants: [
      {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],
    lastMessage: {
      type: Schema.Types.ObjectId,
      ref: "Message",
    },
  },
  { timestamps: true }
);

// Always sort participants before saving (for consistent order)
conversationSchema.pre("save", function (next) {
  this.participants.sort();
  next();
});

// Unique 1:1 conversation between two users
conversationSchema.index(
  { "participants.0": 1, "participants.1": 1 },
  { unique: true }
);

export const Conversation = mongoose.model<IConversation>(
  "Conversation",
  conversationSchema
);
