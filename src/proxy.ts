import { NextRequest, NextResponse } from 'next/server'

/**
 * 统一前置拦截
 */
export function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl

    // 只拦截需要登录的接口
    const needAuth =
        pathname.startsWith('/api/auth/me') ||
        pathname.startsWith('/api/article/list')

    if (!needAuth) {
        return NextResponse.next()
    }

    const token = request.cookies.get('token')?.value

    if (!token) {
        return NextResponse.json(
            {
                code: 401,
                message: '未登录，请先登录',
                data: null,
            },
            { status: 401 }
        )
    }

    return NextResponse.next()
}

/**
 * 匹配需要拦截的路由
 */
export const config = {
    matcher: ['/api/auth/me', '/api/article/list'],
}