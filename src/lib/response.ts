import { NextResponse } from 'next/server'

/**
 * 成功返回
 */
export function success(data: unknown, message = 'success') {
    return NextResponse.json({
        code: 200,
        message,
        data,
    })
}

/**
 * 失败返回
 */
export function fail(message = 'fail', code = 400) {
    return NextResponse.json(
        {
            code,
            message,
            data: null,
        },
        { status: code }
    )
}

/**
 * 未登录返回
 */
export function unauthorized(message = '未登录或登录已失效') {
    return NextResponse.json(
        {
            code: 401,
            message,
            data: null,
        },
        { status: 401 }
    )
}