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
        const articleId = Number(id);

        if (!Number.isInteger(articleId) || articleId <= 0) {
            return NextResponse.json(
                {
                    code: 400,
                    message: "文章ID不合法",
                },
                { status: 400 }
            );
        }

        const article = await prisma.article.findFirst({
            where: {
                id: articleId,
                deletedAt: null,
            },
            include: {
                author: {
                    include: {
                        profile: true,
                    },
                },
                coverImage: true,
                articleImages: {
                    include: {
                        image: true,
                    },
                    orderBy: {
                        sortOrder: "desc",
                    },
                },
                categories: {
                    include: {
                        category: true,
                    },
                },
            },
        });

        if (!article) {
            return NextResponse.json(
                {
                    code: 404,
                    message: "文章不存在",
                },
                { status: 404 }
            );
        }

        return NextResponse.json({
            code: 200,
            message: "获取成功",
            data: {
                id: article.id,
                title: article.title,
                slug: article.slug,
                summary: article.summary,
                content: article.content,
                contentType: article.contentType,
                status: article.status,
                isTop: article.isTop,
                sortOrder: article.sortOrder,
                viewCount: article.viewCount,
                likeCount: article.likeCount,
                publishedAt: article.publishedAt,
                createdAt: article.createdAt,
                updatedAt: article.updatedAt,
                author: article.author
                    ? {
                        id: article.author.id,
                        nickname: article.author.profile?.nickname ?? null,
                        realName: article.author.profile?.realName ?? null,
                    }
                    : null,
                coverImage: article.coverImage,
                articleImages: article.articleImages.map((item) => ({
                    id: item.id,
                    sortOrder: item.sortOrder,
                    remark: item.remark,
                    image: item.image,
                })),
                categories: article.categories.map((item) => ({
                    id: item.category.id,
                    name: item.category.name,
                    slug: item.category.slug,
                })),
            },
        });
    } catch (error) {
        console.error("文章详情接口错误:", error);
        return NextResponse.json(
            {
                code: 500,
                message: "服务器内部错误",
            },
            { status: 500 }
        );
    }
}

export async function DELETE(_: Request, context: RouteContext) {
    try {
        const { id } = await context.params;
        const articleId = Number(id);

        if (!Number.isInteger(articleId) || articleId <= 0) {
            return NextResponse.json(
                {
                    code: 400,
                    message: "文章ID不合法",
                },
                { status: 400 }
            );
        }

        const article = await prisma.article.findUnique({
            where: { id: articleId },
        });

        if (!article || article.deletedAt) {
            return NextResponse.json(
                {
                    code: 404,
                    message: "文章不存在",
                },
                { status: 404 }
            );
        }

        await prisma.article.update({
            where: { id: articleId },
            data: {
                deletedAt: new Date(),
            },
        });

        return NextResponse.json({
            code: 200,
            message: "删除成功",
        });
    } catch (error) {
        console.error("删除文章接口错误:", error);
        return NextResponse.json(
            {
                code: 500,
                message: "服务器内部错误",
            },
            { status: 500 }
        );
    }
}