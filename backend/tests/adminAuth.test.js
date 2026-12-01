import assert from "node:assert/strict";
import { after, test } from "node:test";
import jwt from "jsonwebtoken";
import { adminLogin } from "../controllers/adminController.js";
import adminAuthMiddleware from "../middleware/adminAuth.js";

const originalEnv = {
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
  ADMIN_USERNAME: process.env.ADMIN_USERNAME,
  JWT_SECRET: process.env.JWT_SECRET,
};

process.env.ADMIN_USERNAME = "test-admin";
process.env.ADMIN_PASSWORD = "a-long-test-password";
process.env.JWT_SECRET = "test-jwt-secret-for-admin-auth";

after(() => {
  for (const [key, value] of Object.entries(originalEnv)) {
    if (value === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }
});

const invokeLogin = (body) => {
  let statusCode = 200;
  let responseBody;
  const response = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    },
  };

  adminLogin({ body }, response);
  return { statusCode, responseBody };
};

const invokeMiddleware = (authorization) => {
  let statusCode = 200;
  let responseBody;
  let nextCalled = false;
  const response = {
    status(code) {
      statusCode = code;
      return this;
    },
    json(body) {
      responseBody = body;
      return this;
    },
  };

  adminAuthMiddleware(
    { get: () => authorization },
    response,
    () => {
      nextCalled = true;
    }
  );
  return { statusCode, responseBody, nextCalled };
};

test("admin login issues a short-lived admin token for valid environment credentials", () => {
  const { statusCode, responseBody } = invokeLogin({
    username: process.env.ADMIN_USERNAME,
    password: process.env.ADMIN_PASSWORD,
  });

  assert.equal(statusCode, 200);
  assert.equal(responseBody.success, true);
  assert.equal(jwt.verify(responseBody.token, process.env.JWT_SECRET).role, "admin");
});

test("admin login rejects invalid credentials", () => {
  const { statusCode, responseBody } = invokeLogin({
    username: process.env.ADMIN_USERNAME,
    password: "incorrect-password",
  });

  assert.equal(statusCode, 401);
  assert.equal(responseBody.success, false);
});

test("admin middleware requires a bearer token", () => {
  const { statusCode, nextCalled } = invokeMiddleware(undefined);

  assert.equal(statusCode, 401);
  assert.equal(nextCalled, false);
});

test("admin middleware rejects tokens without the admin role", () => {
  const token = jwt.sign({ id: "customer-id" }, process.env.JWT_SECRET);
  const { statusCode, nextCalled } = invokeMiddleware(`Bearer ${token}`);

  assert.equal(statusCode, 403);
  assert.equal(nextCalled, false);
});

test("admin middleware accepts an admin-role bearer token", () => {
  const token = jwt.sign({ role: "admin" }, process.env.JWT_SECRET);
  const { nextCalled } = invokeMiddleware(`Bearer ${token}`);

  assert.equal(nextCalled, true);
});
