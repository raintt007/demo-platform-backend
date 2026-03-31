import jwt from "jsonwebtoken";
import {StringValue} from "ms";

export interface AccessTokenPayload {
    userId: number;
    account: string;
}

export interface RefreshTokenPayload {
    userId: number;
    account: string;
    tokenVersion?: number;
}

const accessSecret = process.env.JWT_ACCESS_SECRET as string;
const refreshSecret = process.env.JWT_REFRESH_SECRET as string;

if (!accessSecret || !refreshSecret) {
    throw new Error("JWT secret is missing in .env");
}

const accessExpiresIn: StringValue =
    (process.env.ACCESS_TOKEN_EXPIRES as StringValue) || "2h";

const refreshExpiresIn: StringValue =
    `${Number(process.env.REFRESH_TOKEN_EXPIRES_DAYS || 7)}d` as StringValue;


export function signAccessToken(payload: AccessTokenPayload) {
    return jwt.sign(payload, accessSecret, {
        expiresIn: accessExpiresIn,
    });
}

export function signRefreshToken(payload: RefreshTokenPayload) {
    return jwt.sign(payload, refreshSecret, {
        expiresIn: refreshExpiresIn,
    });
}

export function verifyAccessToken(token: string) {
    return jwt.verify(token, accessSecret) as AccessTokenPayload;
}

export function verifyRefreshToken(token: string) {
    return jwt.verify(token, refreshSecret) as RefreshTokenPayload;
}