import { Router } from "express";
import { userController } from "../controllers/user.controller";
import { authMiddleware } from "../middlewares/auth.middleware";

export const userRoutes = Router();

userRoutes.post("/users/register", userController.register);
userRoutes.post("/users/login", userController.login);
userRoutes.post("/users/forgot-password", userController.requestPasswordReset);
userRoutes.post("/users/reset-password", userController.resetPassword);
userRoutes.post("/users/google", userController.googleLogin);
userRoutes.post("/auth/register", userController.register);
userRoutes.post("/auth/login", userController.login);
userRoutes.get("/users/me", authMiddleware, userController.profile);
userRoutes.get("/users/search", authMiddleware, userController.search);
userRoutes.get("/users/:id", authMiddleware, userController.publicProfile);
userRoutes.post("/users/:id/rating", authMiddleware, userController.rate);
userRoutes.put("/users/me", authMiddleware, userController.updateProfile);
