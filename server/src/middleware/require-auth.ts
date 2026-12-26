import type {RequestHandler} from 'express';
import { verifyAccessToken } from '../lib/jwt.js';
import { readAuthCookie } from '../lib/auth-cookie.js';
import { isTrustedOrigin } from './validate-origin.js';


export const requireAuth: RequestHandler = (req, res, next) => {
    const header = req.get('Authorization') ?? "";
    const bearerToken = /^Bearer\s+(\S+)$/i.exec(header)?.[1];
    const cookieToken = readAuthCookie(req.get('Cookie'));
    const token = bearerToken ?? cookieToken;
    if (!token) {
        return res.status(401).json({ message: 'Unauthorized' });
    }
    if (!bearerToken && !['GET', 'HEAD', 'OPTIONS'].includes(req.method) && !isTrustedOrigin(req)) {
        return res.status(403).json({ error: 'Invalid request origin' });
    }
    const userId = token ? verifyAccessToken(token) : null;

    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    res.locals.userId = userId;
    next();
}
