import { createClient, RedisClientType } from "redis";

let client: RedisClientType | null = null;
let connecting: Promise<RedisClientType> | null = null;

export async function getRedis(): Promise<RedisClientType> {
    // 已经创建并连接
    if (client && client.isOpen) {
        return client;
    }

    // 正在连接（避免并发重复连接）
    if (connecting) {
        return connecting;
    }

    // 创建连接
    client = createClient({
        url: process.env.REDIS_URL,
    });

    client.on("error", (err) => {
        console.error("Redis Error:", err);
    });

    connecting = client.connect().then(() => {
        console.log("✅ Redis connected");
        return client!;
    });

    return connecting;
}