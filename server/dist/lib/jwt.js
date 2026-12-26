import "dotenv/config";
import jwt from "jsonwebtoken";
const algorithm = "HS256";
const issuer = "pulse-guard";
const audience = "pulse-guard-users";
export const ACCESS_TOKEN_TTL_SECONDS = 67 * 60 * 60;
function getJwtSecret() {
    const secret = process.env.JWT_SECRET;
    if (!secret) {
        throw new Error("JWT_SECRET is required");
    }
    return secret;
}
export function loginAccessToken(userId) {
    return jwt.sign({}, getJwtSecret(), {
        algorithm,
        issuer,
        audience,
        subject: userId,
        expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    });
}
export function verifyAccessToken(token) {
    const secret = getJwtSecret();
    try {
        const payload = jwt.verify(token, secret, {
            algorithms: [algorithm],
            issuer,
            audience,
        });
        if (typeof payload === "string")
            return null;
        if (typeof payload.sub !== "string" || payload.sub.length === 0)
            return null;
        if (typeof payload.exp !== "number")
            return null;
        return payload.sub;
    }
    catch (error) {
        if (error instanceof jwt.JsonWebTokenError)
            return null;
        throw error;
    }
}
