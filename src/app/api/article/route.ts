import { NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { ArticleStatus } from "@/generated/prisma/enums";
import { generateUniqueArticleSlug } from "@/lib/slug";

type CreateArticleBody = {
    title?: string;
    slug?: string;
    summary?: string;
    content?: string;
    contentType?: string;
    coverImageId?: number | null;
    status?: ArticleStatus;
    isTop?: boolean;
    sortOrder?: number;
    publishedAt?: string | null;
    authorId?: number | null;
    categoryIds?: number[];
};

export async function POST(request: Request) {
    try {
        const body = (await request.json()) as CreateArticleBody;

        const title = body.title?.trim();
        const inputSlug = body.slug?.trim() || ""; // 前端传的 slug（可选）

        const summary = body.summary?.trim() || null;
        const content = body.content?.trim() || null;
        const contentType = body.contentType?.trim() || "html";
        const coverImageId = body.coverImageId ?? null;
        const status = body.status ?? ArticleStatus.DRAFT;
        const isTop = body.isTop ?? false;
        const sortOrder = body.sortOrder ?? 0;
        const authorId = body.authorId ?? null;
        const categoryIds = Array.isArray(body.categoryIds) ? body.categoryIds : [];

        // 1. 标题校验
        if (!title) {
            return NextResponse.json(
                {
                    code: 400,
                    message: "文章标题不能为空",
                },
                { status: 400 }
            );
        }

        /**
         * 2. 生成 slug
         * 优先使用前端传入的 slug
         * 如果没有，则使用标题生成
         * 并保证唯一
         */
        const slugSource = inputSlug || title;
        const finalSlug = await generateUniqueArticleSlug(slugSource);

        /**
         * 3. 分类 ID 合法性校验
         */
        const invalidCategoryIds = categoryIds.filter(
            (id) => !Number.isInteger(id) || id <= 0
        );

        if (invalidCategoryIds.length > 0) {
            return NextResponse.json(
                {
                    code: 400,
                    message: "分类ID不合法",
                    data: { invalidCategoryIds },
                },
                { status: 400 }
            );
        }

        /**
         * 4. 校验分类是否存在
         */
        if (categoryIds.length > 0) {
            const categories = await prisma.articleCategory.findMany({
                where: {
                    id: { in: categoryIds },
                },
                select: { id: true },
            });

            const existingIds = categories.map((c) => c.id);

            const missingIds = categoryIds.filter(
                (id) => !existingIds.includes(id)
            );

            if (missingIds.length > 0) {
                return NextResponse.json(
                    {
                        code: 400,
                        message: "部分分类不存在",
                        data: { missingCategoryIds: missingIds },
                    },
                    { status: 400 }
                );
            }
        }

        /**
         * 5. 校验作者
         */
        if (authorId !== null) {
            const author = await prisma.user.findUnique({
                where: { id: authorId },
                select: { id: true },
            });

            if (!author) {
                return NextResponse.json(
                    {
                        code: 400,
                        message: "作者不存在",
                    },
                    { status: 400 }
                );
            }
        }

        /**
         * 6. 校验封面图
         */
        if (coverImageId !== null) {
            const file = await prisma.mediaFile.findUnique({
                where: { id: coverImageId },
                select: { id: true },
            });

            if (!file) {
                return NextResponse.json(
                    {
                        code: 400,
                        message: "封面图不存在",
                    },
                    { status: 400 }
                );
            }
        }

        /**
         * 7. 创建文章
         */
        const article = await prisma.article.create({
            data: {
                title,
                slug: finalSlug, // 使用处理后的 slug
                summary,
                content,
                contentType,
                coverImageId,
                status,
                isTop,
                sortOrder,
                authorId,
                publishedAt:
                    status === ArticleStatus.PUBLISHED
                        ? body.publishedAt
                            ? new Date(body.publishedAt)
                            : new Date()
                        : null,
                categories: categoryIds.length
                    ? {
                        create: categoryIds.map((categoryId) => ({
                            categoryId,
                        })),
                    }
                    : undefined,
            },
            include: {
                author: {
                    include: {
                        profile: true,
                    },
                },
                coverImage: true,
                categories: {
                    include: {
                        category: true,
                    },
                },
            },
        });

        return NextResponse.json({
            code: 200,
            message: "创建成功",
            data: article,
        });
    } catch (error) {
        console.error("创建文章接口错误:", error);

        return NextResponse.json(
            {
                code: 500,
                message: "服务器内部错误",
            },
            { status: 500 }
        );
    }
}