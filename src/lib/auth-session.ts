import { getRedis } from "@/lib/redis";

const REFRESH_DAYS = Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS || 7);
const REFRESH_EXPIRE_SECONDS = REFRESH_DAYS * 24 * 60 * 60;

export async function saveRefreshToken(
    userId: number,
    refreshToken: string,
    extra?: Record<string, unknown>
) {
    const redis = await getRedis();
    const key = `auth:refresh:${userId}:${refreshToken}`;

    await redis.set(
        key,
        JSON.stringify({
            userId,
            ...extra,
            createdAt: Date.now(),
        }),
        { EX: REFRESH_EXPIRE_SECONDS }
    );

    return key;
}

export async function hasRefreshToken(userId: number, refreshToken: string) {
    const redis = await getRedis();
    const key = `auth:refresh:${userId}:${refreshToken}`;
    const value = await redis.get(key);
    return !!value;
}

export async function removeRefreshToken(userId: number, refreshToken: string) {
    const redis = await getRedis();
    const key = `auth:refresh:${userId}:${refreshToken}`;
    await redis.del(key);
}