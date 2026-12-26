import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import argon2 from "argon2";

test("login cookie, protected routes, origin checks and logout", async () => {
  process.env.DATABASE_URL = "postgresql://test:test@127.0.0.1:5432/test";
  process.env.JWT_SECRET = "test-only-secret-do-not-use-in-production";
  process.env.FRONTEND_ORIGIN = "http://localhost:3000";
  process.env.NODE_ENV = "test";
  const { prisma } = await import("../dist/lib/prisma.js");
  const { authRouter } = await import("../dist/routes/auth.routes.js");
  const { requireAuth } = await import("../dist/middleware/require-auth.js");
  const passwordHash = await argon2.hash("correct-password");
  prisma.user.findUnique = async (args) => args.where.email === "test@example.com"
    ? { id: "test-user", name: "Test", email: "test@example.com", passwordHash }
    : args.where.id === "test-user"
      ? { id: "test-user", name: "Test", email: "test@example.com", createdAt: new Date(0) }
      : null;

  const app = express();
  app.use(express.json());
  app.use("/api/v1/auth", authRouter);
  app.post("/protected", requireAuth, (_req, res) => res.sendStatus(204));
  const server = await new Promise((resolve, reject) => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
    listener.once("error", reject);
  });
  const base = `http://127.0.0.1:${server.address().port}`;

  try {
    const login = await fetch(`${base}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      body: JSON.stringify({ email: "test@example.com", password: "correct-password" }),
    });
    assert.equal(login.status, 200);
    const cookie = login.headers.get("set-cookie");
    assert.match(cookie, /HttpOnly/i);
    assert.match(cookie, /SameSite=Lax/i);
    assert.match(cookie, /Max-Age=241200/i);
    assert.equal((await login.json()).data.accessToken, undefined);
    const session = cookie.split(";")[0];

    let response = await fetch(`${base}/api/v1/auth/me`, { headers: { Cookie: session } });
    assert.equal(response.status, 200);
    const me = await response.json();
    assert.equal(me.data.id, "test-user");
    assert.equal(me.data.passwordHash, undefined);
    assert.equal((await fetch(`${base}/api/v1/auth/me`)).status, 401);
    const bearer = `Bearer ${session.slice("pulseguard_access=".length)}`;
    response = await fetch(`${base}/protected`, { method: "POST", headers: { Authorization: bearer } });
    assert.equal(response.status, 204);
    response = await fetch(`${base}/api/v1/auth/me`, { headers: { Cookie: `${session}; ${session}` } });
    assert.equal(response.status, 401);

    response = await fetch(`${base}/protected`, { method: "POST", headers: { Cookie: session, Origin: "https://evil.example" } });
    assert.equal(response.status, 403);
    response = await fetch(`${base}/protected`, { method: "POST", headers: { Cookie: session } });
    assert.equal(response.status, 403);
    response = await fetch(`${base}/protected`, { method: "POST", headers: { Cookie: session, Origin: "http://localhost:3000" } });
    assert.equal(response.status, 204);

    response = await fetch(`${base}/api/v1/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000" },
      body: JSON.stringify({ email: "test@example.com", password: "incorrect-password" }),
    });
    assert.equal(response.status, 401);
    assert.equal(response.headers.get("set-cookie"), null);
    response = await fetch(`${base}/api/v1/auth/login`, { method: "POST", headers: { "Content-Type": "application/json", Origin: "https://evil.example" }, body: "{}" });
    assert.equal(response.status, 403);
    response = await fetch(`${base}/api/v1/auth/logout`, { method: "POST", headers: { Cookie: session, Origin: "http://localhost:3000" } });
    assert.equal(response.status, 204);
    assert.match(response.headers.get("set-cookie"), /Expires=Thu, 01 Jan 1970/i);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await prisma.$disconnect();
  }
});
