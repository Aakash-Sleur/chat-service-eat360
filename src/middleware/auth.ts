import type { Context, Next } from "hono";
import jwt from "jsonwebtoken";

interface UserPayload {
    userId: string;
    emailId: string;
}

const SECRET = process.env.JWT_SECRET;

export async function auth(c:Context, next: Next) {
    try {
        const token = c.req.header("Authorization")?.split(" ")[1];
        if (!token) throw new Error("No token provided");

        const payload = jwt.verify(token, SECRET!) as jwt.JwtPayload & UserPayload;
        console.log(payload)
        c.set("user", payload);

        await next();
    } catch (error) {
        console.error(error);
        return c.json({ message: "Unauthorized" }, 401);
    }
}