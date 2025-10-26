import "hono"

declare module "hono" {
    interface ContextVariableMap {
        user: {
            userId: string,
            emailId: string
        }
    }
}