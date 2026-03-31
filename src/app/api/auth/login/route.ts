import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import prisma from "@/lib/prisma";
import { AuthType, UserStatus } from "@/generated/prisma/enums";
import { signAccessToken, signRefreshToken } from "@/lib/jwt";
import { saveRefreshToken } from "@/lib/auth-session";

type LoginRequestBody = {
    account?: string;
    password?: string;
};

export async function POST(request: Request) {
    try {
        const body = (await request.json()) as LoginRequestBody;
        const account = body.account?.trim();
        const password = body.password?.trim();

        // 1. 基础参数校验
        if (!account || !password) {
            return NextResponse.json(
                {
                    code: 400,
                    message: "账号和密码不能为空",
                },
                { status: 400 }
            );
        }

        // 2. 查找账号认证记录
        const authRecord = await prisma.userAuth.findFirst({
            where: {
                authType: AuthType.PASSWORD,
                identifier: account,
            },
            include: {
                user: {
                    include: {
                        profile: true,
                        userRoles: {
                            include: {
                                role: true,
                            },
                        },
                    },
                },
            },
        });

        if (!authRecord) {
            return NextResponse.json(
                {
                    code: 401,
                    message: "账号或密码错误",
                },
                { status: 401 }
            );
        }

        // 3. 校验是否设置密码
        if (!authRecord.credential) {
            return NextResponse.json(
                {
                    code: 401,
                    message: "该账号未设置密码",
                },
                { status: 401 }
            );
        }

        // 4. 校验密码
        const isPasswordValid = await bcrypt.compare(
            password,
            authRecord.credential
        );

        if (!isPasswordValid) {
            return NextResponse.json(
                {
                    code: 401,
                    message: "账号或密码错误",
                },
                { status: 401 }
            );
        }

        // 5. 校验用户状态
        if (authRecord.user.status !== UserStatus.ENABLED) {
            return NextResponse.json(
                {
                    code: 403,
                    message: "账号已被禁用",
                },
                { status: 403 }
            );
        }

        // 6. 生成 accessToken
        const accessToken = signAccessToken({
            userId: authRecord.user.id,
            account,
        });

        // 7. 生成 refreshToken
        const refreshToken = signRefreshToken({
            userId: authRecord.user.id,
            account,
        });

        // 8. refreshToken 存 Redis
        await saveRefreshToken(authRecord.user.id, refreshToken, {
            account,
            authType: authRecord.authType,
        });

        // 9. 返回响应，并把 refreshToken 写入 cookie
        const response = NextResponse.json({
            code: 200,
            message: "登录成功",
            data: {
                token: accessToken,
                user: {
                    id: authRecord.user.id,
                    status: UserStatus[authRecord.user.status],
                    nickname: authRecord.user.profile?.nickname ?? null,
                    avatar: authRecord.user.profile?.avatarFileId ?? null,
                    roles: authRecord.user.userRoles.map((item) => ({
                        id: item.role.id,
                        name: item.role.name,
                        code: item.role.code,
                    })),
                },
            },
        });

        response.cookies.set("refreshToken", refreshToken, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge:
                Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS || 7) * 24 * 60 * 60,
        });

        return response;
    } catch (error) {
        console.error("登录接口错误:", error);

        return NextResponse.json(
            {
                code: 500,
                message: "服务器内部错误",
            },
            { status: 500 }
        );
    }
}