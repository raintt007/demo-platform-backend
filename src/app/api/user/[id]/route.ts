import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";

type RouteContext = {
    params: Promise<{
        id: string;
    }>;
};

export async function GET(_: Request, context: RouteContext) {
    try {
        const { id } = await context.params;
        const userId = Number(id);

        if (!Number.isInteger(userId) || userId <= 0) {
            return NextResponse.json(
                {
                    code: 400,
                    message: "用户ID不合法",
                },
                { status: 400 }
            );
        }

        const user = await prisma.user.findUnique({
            where: { id: userId },
            include: {
                profile: true,
                auths: true,
                userRoles: {
                    include: {
                        role: true,
                    },
                },
            },
        });

        if (!user) {
            return NextResponse.json(
                {
                    code: 404,
                    message: "用户不存在",
                },
                { status: 404 }
            );
        }

        return NextResponse.json({
            code: 200,
            message: "获取成功",
            data: {
                id: user.id,
                status: user.status,
                lastLoginAt: user.lastLoginAt,
                remark: user.remark,
                createdAt: user.createdAt,
                updatedAt: user.updatedAt,
                profile: user.profile,
                auths: user.auths.map((auth) => ({
                    id: auth.id,
                    authType: auth.authType,
                    provider: auth.provider,
                    providerUserId: auth.providerUserId,
                    unionId: auth.unionId,
                    identifier: auth.identifier,
                    isVerified: auth.isVerified,
                    verifiedAt: auth.verifiedAt,
                    lastUsedAt: auth.lastUsedAt,
                    createdAt: auth.createdAt,
                })),
                roles: user.userRoles.map((ur) => ({
                    id: ur.role.id,
                    name: ur.role.name,
                    code: ur.role.code,
                })),
            },
        });
    } catch (error) {
        console.error("用户详情接口错误:", error);
        return NextResponse.json(
            {
                code: 500,
                message: "服务器内部错误",
            },
            { status: 500 }
        );
    }
}