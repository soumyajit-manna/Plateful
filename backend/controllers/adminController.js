import { timingSafeEqual } from "node:crypto";
import jwt from "jsonwebtoken";

const secretsMatch = (candidate, expected) => {
  const candidateBuffer = Buffer.from(candidate);
  const expectedBuffer = Buffer.from(expected);

  return (
    candidateBuffer.length === expectedBuffer.length &&
    timingSafeEqual(candidateBuffer, expectedBuffer)
  );
};

const adminLogin = (req, res) => {
  const { ADMIN_USERNAME, ADMIN_PASSWORD, JWT_SECRET } = process.env;
  if (
    !ADMIN_USERNAME ||
    !ADMIN_PASSWORD ||
    ADMIN_PASSWORD.length < 16 ||
    !JWT_SECRET
  ) {
    console.error(
      "Admin login is unavailable: configure ADMIN_USERNAME, a 16-character ADMIN_PASSWORD, and JWT_SECRET."
    );
    return res.status(503).json({
      success: false,
      message: "Admin login is not configured.",
    });
  }

  const { username, password } = req.body ?? {};
  if (typeof username !== "string" || typeof password !== "string") {
    return res.status(400).json({
      success: false,
      message: "Username and password are required.",
    });
  }

  if (
    !secretsMatch(username, ADMIN_USERNAME) ||
    !secretsMatch(password, ADMIN_PASSWORD)
  ) {
    return res.status(401).json({
      success: false,
      message: "Invalid username or password.",
    });
  }

  try {
    const token = jwt.sign(
      { role: "admin" },
      JWT_SECRET,
      { expiresIn: "8h", subject: ADMIN_USERNAME }
    );
    return res.json({ success: true, token });
  } catch (error) {
    console.error("Could not issue an admin session:", error);
    return res.status(500).json({
      success: false,
      message: "Could not start an admin session.",
    });
  }
};

export { adminLogin };
