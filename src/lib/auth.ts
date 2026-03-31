import jwt from 'jsonwebtoken'
import { cookies } from 'next/headers'

/**
 * JWT 负载类型
 */
export interface JwtPayload {
    userId: number
    account?: string
}

/**
 * 从 cookie 中获取 token
 */
export async function getTokenFromCookie() {
    const cookieStore = await cookies()
    return cookieStore.get('token')?.value
}

/**
 * 校验 token 并返回用户信息
 */
export async function verifyAuth() {
    const token = await getTokenFromCookie()

    if (!token) {
        throw new Error('未登录')
    }

    try {
        const payload = jwt.verify(
            token,
            process.env.JWT_SECRET as string
        ) as JwtPayload

        return payload
    } catch {
        throw new Error('登录已失效')
    }
}