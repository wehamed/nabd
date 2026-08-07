import { Router } from "express";
import { z } from "zod";
import { authService } from "./service.js";
import { authenticate } from "../../middleware/jwt.js";

export const authRoutes = Router();

const registerSchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  role: z.enum(["COACH", "CLIENT"]).optional(),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

authRoutes.post("/register", async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const result = await authService.register(data.name, data.email, data.password, data.role);
    res.status(201).json({ data: result });
  } catch (err) { next(err); }
});

authRoutes.post("/login", async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);
    const result = await authService.login(data.email, data.password);
    res.json({ data: result });
  } catch (err) { next(err); }
});

authRoutes.post("/refresh", async (req, res, next) => {
  try {
    const { refreshToken } = z.object({ refreshToken: z.string() }).parse(req.body);
    const result = await authService.refresh(refreshToken);
    res.json({ data: result });
  } catch (err) { next(err); }
});

authRoutes.get("/verify-email", async (req, res, next) => {
  try {
    const { token } = z.object({ token: z.string() }).parse(req.query);
    await authService.verifyEmail(token);
    res.json({ data: { message: "Email verified successfully" } });
  } catch (err) { next(err); }
});

authRoutes.post("/forgot-password", async (req, res, next) => {
  try {
    const { email } = z.object({ email: z.string().email() }).parse(req.body);
    await authService.forgotPassword(email);
    res.json({ data: { message: "If the email exists, a reset link has been sent" } });
  } catch (err) { next(err); }
});

authRoutes.post("/reset-password", async (req, res, next) => {
  try {
    const { token, password } = z.object({ token: z.string(), password: z.string().min(8) }).parse(req.body);
    await authService.resetPassword(token, password);
    res.json({ data: { message: "Password reset successfully" } });
  } catch (err) { next(err); }
});

authRoutes.get("/me", authenticate, async (req, res, next) => {
  try {
    const user = await authService.getMe(req.user!.userId);
    res.json({ data: user });
  } catch (err) { next(err); }
});
