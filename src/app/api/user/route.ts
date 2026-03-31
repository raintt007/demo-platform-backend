import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { UserStatus } from "@/generated/prisma/enums";

export async function GET(request: Request) {
    try {
        const { searchParams } = new URL(request.url);

        const page = Math.max(Number(searchParams.get("page") || 1), 1);
        const pageSize = Math.min(
            Math.max(Number(searchParams.get("pageSize") || 10), 1),
            100
        );
        const keyword = searchParams.get("keyword")?.trim() || "";
        const status = searchParams.get("status")?.trim();

        const skip = (page - 1) * pageSize;

        const where = {
            ...(status &&
            Object.values(UserStatus).includes(status as UserStatus)
                ? { status: status as UserStatus }
                : {}),
            ...(keyword
                ? {
                    OR: [
                        {
                            profile: {
                                nickname: {
                                    contains: keyword,
                                },
                            },
                        },
                        {
                            profile: {
                                realName: {
                                    contains: keyword,
                                },
                            },
                        },
                    ],
                }
                : {}),
        };

        const [list, total] = await Promise.all([
            prisma.user.findMany({
                where,
                skip,
                take: pageSize,
                orderBy: {
                    id: "desc",
                },
                include: {
                    profile: true,
                    userRoles: {
                        include: {
                            role: true,
                        },
                    },
                },
            }),
            prisma.user.count({ where }),
        ]);

        return NextResponse.json({
            code: 200,
            message: "获取成功",
            data: {
                list: list.map((item) => ({
                    id: item.id,
                    status: item.status,
                    lastLoginAt: item.lastLoginAt,
                    remark: item.remark,
                    createdAt: item.createdAt,
                    updatedAt: item.updatedAt,
                    profile: {
                        nickname: item.profile?.nickname ?? null,
                        realName: item.profile?.realName ?? null,
                        avatarFileId: item.profile?.avatarFileId ?? null,
                        gender: item.profile?.gender ?? null,
                        phone: item.profile?.phone ?? null,
                        email: item.profile?.email ?? null,
                        province: item.profile?.province ?? null,
                        city: item.profile?.city ?? null,
                    },
                    roles: item.userRoles.map((ur) => ({
                        id: ur.role.id,
                        name: ur.role.name,
                        code: ur.role.code,
                    })),
                })),
                pagination: {
                    page,
                    pageSize,
                    total,
                    totalPages: Math.ceil(total / pageSize),
                },
            },
        });
    } catch (error) {
        console.error("用户列表接口错误:", error);
        return NextResponse.json(
            {
                code: 500,
                message: "服务器内部错误",
            },
            { status: 500 }
        );
    }
}