
import { Request, Response, NextFunction } from "express";
import { getMembership } from "../modules/worspace/workspace.service";
enum Role {
    OWNER = 3,
    EDITOR = 2,
    VIEWER = 1
}

export const requiredRoles = (minRole: Role) => {

    return async (req: Request, res: Response, next: NextFunction) => {

        try {
            // Get authenticated user's ID
            const userId = (req as any).userId;

            if (!userId) {
                return res.status(401).json({
                    message: "LOGIN AGAIN"
                });
            }

            // Get workspace ID from URL params
            const { workspaceId } = req.params;

            if (!workspaceId) {
                return res.status(400).json({
                    message: "WORKSPACE ID REQUIRED"
                });
            }
            if (typeof workspaceId !== "string") {
                return res.status(400).json({
                    message: "INVALID WORKSPACE ID"
                });
            }

            // Check membership
            const membership = await getMembership(workspaceId, userId);

            if (!membership) {
                return res.status(404).json({
                    message: "WORKSPACE NOT FOUND"
                });
            }

            // Check role hierarchy
            const userRole = Role[membership.role];

            if (userRole < minRole) {
                return res.status(403).json({
                    message: "INSUFFICIENT PERMISSIONS"
                });
            }

            // Attach membership to request
            (req as any).membership = membership;

            next();

        } catch (err) {
            console.error("Role middleware error:", err);

            return res.status(500).json({
                message: "INTERNAL SERVER ERROR"
            });
        }
    };
};
 