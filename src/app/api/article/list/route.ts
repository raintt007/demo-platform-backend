import prisma from "@/lib/prisma";
import { verifyAuth } from '@/lib/auth'
import { success, unauthorized, fail } from '@/lib/response'

/**
 * 获取文章列表
 */
export async function GET(request: Request) {
    try {
        // 1. 校验登录状态
        await verifyAuth()

        // 2. 获取分页参数
        const { searchParams } = new URL(request.url)
        const page = Number(searchParams.get('page') || 1)
        const pageSize = Number(searchParams.get('pageSize') || 10)

        const safePage = page > 0 ? page : 1
        const safePageSize = pageSize > 0 ? pageSize : 10
        const skip = (safePage - 1) * safePageSize

        // 3. 查询文章列表
        const [list, total] = await Promise.all([
            prisma.article.findMany({
                skip,
                take: safePageSize,
                orderBy: {
                    createdAt: 'desc',
                },
                select: {
                    id: true,
                    title: true,
                    slug: true,
                    summary: true,
                    coverImage: true,
                    status: true,
                    createdAt: true,
                },
            }),
            prisma.article.count(),
        ])

        // 4. 返回结果
        return success(
            {
                list,
                total,
                page: safePage,
                pageSize: safePageSize,
            },
            '获取文章列表成功'
        )
    } catch (error) {
        console.error('获取文章列表失败:', error)

        const message =
            error instanceof Error ? error.message : '服务器内部错误'

        if (message === '未登录' || message === '登录已失效') {
            return unauthorized(message)
        }

        return fail('服务器内部错误', 500)
    }
}