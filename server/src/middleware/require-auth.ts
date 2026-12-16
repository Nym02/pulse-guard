import type {RequestHandler} from 'express';
import { verifyAccessToken } from '../lib/jwt.js';


export const requireAuth: RequestHandler = (req, res, next) => {
    const header = req.get('Authorization') ?? "";
    const token = /^Bearer\s+(\S+)$/i.exec(header)?.[1];
    if (!token) {
        return res.status(401).json({ message: 'Unauthorized' });
    }
    const userId = token ? verifyAccessToken(token) : null;

    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized' });
    }

    res.locals.userId = userId;
    next();
}
