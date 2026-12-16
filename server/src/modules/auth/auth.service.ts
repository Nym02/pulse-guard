import argon2 from 'argon2';
import {prisma } from '../../lib/prisma.js';
import type {LoginInput, RegisterInput} from './auth.schema.js';


export async function registerUser (input: RegisterInput) {
    const passwordHash = await argon2.hash(input?.password, {
        type: argon2.argon2id,
    })

    const user = prisma.user.create({
        data: {
            name: input?.name,
            email: input?.email,
            passwordHash,
        },
        select: {
            id: true,
            name: true,
            email: true,
            createdAt: true,
        }
    })

    return user;
}


export async function verifyLogin(input: LoginInput) {
    const user = await prisma.user.findUnique({
        where: {email: input?.email},
        select: {
            id: true, name: true, email: true, passwordHash: true
        }
    })

    if (!user) return null;

    const passwordMatches = await argon2.verify(user.passwordHash, input?.password);

    if(!passwordMatches) return null;

    return {
        id: user.id,
        name: user.name,
        email: user.email
    }
}
