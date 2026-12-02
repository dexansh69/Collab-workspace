
import { workspaceSchemaUser } from "./workspace.types";
import { Request, Response } from "express";
import { prisma } from "@collab/db";

export const workspaceCreate = async (req: Request, res: Response) => {

    const { name, description } = req.body;

    const checkSchemaUser = workspaceSchemaUser.safeParse({ name, description });

    if (!checkSchemaUser.success) {
        return res.status(400).json({
            message: "INVALID INPUT"
        });
    }

    const parsedName = checkSchemaUser.data.name;
    const parsedDescription = checkSchemaUser.data.description;

    // Get authenticated user's ID from authMiddleware
    const userId = (req as any).user?.id;

    if (!userId) {
        return res.status(401).json({
            message: "LOGIN AGAIN"
        });
    }

    try {
        // Create workspace and assign creator as OWNER
        const creatingWorkspaceDB = await prisma.workspace.create({
            data: {
                name: parsedName,
                description: parsedDescription,
                createdById: userId,
                members: {
                    create: {
                        userId: userId,
                        role: "OWNER"
                    }
                }
            }
        });

        return res.status(201).json({
            message: "WORKSPACE CREATED SUCCESSFULLY",
            workspace: creatingWorkspaceDB
        });

    } catch (err) {
        console.error("Workspace creation error:", err);

        return res.status(500).json({
            message: "INTERNAL SERVER ERROR"
        });
    }
};

export const workspaceList = async (req: Request, res: Response) => {

    const userId = (req as any).userId;

    if (!userId) {
        return res.status(401).json({
            message: "LOGIN AGAIN"
        });
    }

    try {
        const workspaces = await prisma.workspaceMember.findMany({
            where: {
                userId: userId
            },
            include: {
                workspace: true
            }
        });

        return res.status(200).json({
            message: "WORKSPACES FETCHED SUCCESSFULLY",
            workspaces: workspaces.map((member) => ({
                ...member.workspace,
                role: member.role
            }))
        });

    } catch (err) {
        console.error("Workspace listing error:", err);

        return res.status(500).json({
            message: "INTERNAL SERVER ERROR"
        });
    }
};
