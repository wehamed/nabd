import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";
import { prisma } from "../../shared/prisma.js";
import { env } from "../../config/env.js";
import { AppError, NotFoundError, ConflictError } from "../../shared/errors.js";
import { logger } from "../../shared/logger.js";

export const authService = {
  async register(name: string, email: string, password: string, role: "COACH" | "CLIENT" = "CLIENT") {
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new ConflictError("Email already registered");

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { name, email, passwordHash, role },
    });

    const token = crypto.randomBytes(32).toString("hex");
    await prisma.emailVerification.create({
      data: {
        userId: user.id,
        token,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });

    const accessToken = jwt.sign({ userId: user.id, role: user.role }, env.JWT_SECRET, { expiresIn: "15m" });
    const refreshToken = jwt.sign({ userId: user.id, role: user.role }, env.JWT_REFRESH_SECRET, { expiresIn: "7d" });

    logger.info({ userId: user.id, role: user.role }, "User registered");
    return { user: { id: user.id, name: user.name, email: user.email, role: user.role }, accessToken, refreshToken, verificationToken: token };
  },

  async login(email: string, password: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || !user.passwordHash) throw new AppError(401, "Invalid email or password", "INVALID_CREDENTIALS");

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new AppError(401, "Invalid email or password", "INVALID_CREDENTIALS");

    const accessToken = jwt.sign({ userId: user.id, role: user.role }, env.JWT_SECRET, { expiresIn: "15m" });
    const refreshToken = jwt.sign({ userId: user.id, role: user.role }, env.JWT_REFRESH_SECRET, { expiresIn: "7d" });

    return { user: { id: user.id, name: user.name, email: user.email, role: user.role }, accessToken, refreshToken };
  },

  async refresh(refreshToken: string) {
    try {
      const payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET) as { userId: string; role: "COACH" | "CLIENT" };
      const user = await prisma.user.findUnique({ where: { id: payload.userId } });
      if (!user) throw new AppError(401, "User not found", "UNAUTHORIZED");

      const newAccessToken = jwt.sign({ userId: user.id, role: user.role }, env.JWT_SECRET, { expiresIn: "15m" });
      const newRefreshToken = jwt.sign({ userId: user.id, role: user.role }, env.JWT_REFRESH_SECRET, { expiresIn: "7d" });
      return { accessToken: newAccessToken, refreshToken: newRefreshToken };
    } catch {
      throw new AppError(401, "Invalid refresh token", "UNAUTHORIZED");
    }
  },

  async verifyEmail(token: string) {
    const verification = await prisma.emailVerification.findUnique({ where: { token } });
    if (!verification || verification.expiresAt < new Date()) {
      throw new AppError(400, "Invalid or expired verification token", "INVALID_TOKEN");
    }
    await prisma.user.update({ where: { id: verification.userId }, data: { emailVerified: true } });
    await prisma.emailVerification.delete({ where: { id: verification.id } });
    logger.info({ userId: verification.userId }, "Email verified");
  },

  async forgotPassword(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return;
    const token = crypto.randomBytes(32).toString("hex");
    await prisma.passwordReset.create({
      data: {
        userId: user.id,
        token,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    logger.info({ userId: user.id }, "Password reset token generated");
    return token;
  },

  async resetPassword(token: string, newPassword: string) {
    const reset = await prisma.passwordReset.findUnique({ where: { token } });
    if (!reset || reset.expiresAt < new Date() || reset.usedAt) {
      throw new AppError(400, "Invalid or expired reset token", "INVALID_TOKEN");
    }
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await prisma.user.update({ where: { id: reset.userId }, data: { passwordHash } });
    await prisma.passwordReset.update({ where: { id: reset.id }, data: { usedAt: new Date() } });
    logger.info({ userId: reset.userId }, "Password reset completed");
  },

  async getMe(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new NotFoundError("User");
    return { id: user.id, name: user.name, email: user.email, role: user.role, emailVerified: user.emailVerified, createdAt: user.createdAt };
  },
};
