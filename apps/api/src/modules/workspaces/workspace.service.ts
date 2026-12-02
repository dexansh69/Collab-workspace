import {prisma} from "@collab/db"



export const getMembership= async (workspaceId:string,userId:string)=>{
    const workspaceDataMember= await prisma.workspaceMember.findUnique({
        where: {
           workspaceId_userId: {
            workspaceId: workspaceId,
            userId: userId
        }
        }
    })
    if(!workspaceDataMember){
        throw null;
    }
    const role = workspaceDataMember?.role;
    return workspaceDataMember;
}