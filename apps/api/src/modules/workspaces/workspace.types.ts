import z from "zod";

export const workspaceSchemaUser=z.strictObject({
    name:z.string().max(100),
    description:z.string().max(1000).optional()
})


