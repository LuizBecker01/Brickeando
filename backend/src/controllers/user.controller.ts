import { NextFunction, Request, Response } from "express";
import { userService } from "../services/user.service";

export const userController = {
  async register(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const user = await userService.register(req.body);
      res.status(201).json(user);
    } catch (error) {
      next(error);
    }
  },

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await userService.login(req.body);
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  async requestPasswordReset(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { email } = req.body as { email?: string };
      const result = await userService.requestPasswordReset(email ?? "");
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  async resetPassword(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { token, password } = req.body as {
        token?: string;
        password?: string;
      };
      const result = await userService.resetPassword(
        token ?? "",
        password ?? "",
      );
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  async googleLogin(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const { credential } = req.body as { credential?: string };
      const result = await userService.loginWithGoogle(credential ?? "");
      res.status(200).json(result);
    } catch (error) {
      next(error);
    }
  },

  async profile(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const userId = req.user?.id;

      if (!userId) {
        res.status(401).json({ message: "Usuário não autenticado." });
        return;
      }

      const profile = await userService.getProfile(userId);
      res.status(200).json(profile);
    } catch (error) {
      next(error);
    }
  },

  async search(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const users = await userService.searchUsers(String(req.query.search ?? ""));
      res.status(200).json(users);
    } catch (error) {
      next(error);
    }
  },

  async publicProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const profile = await userService.getPublicProfile(req.params.id, req.user?.id);
      res.status(200).json(profile);
    } catch (error) {
      next(error);
    }
  },

  async rate(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const value = Number((req.body as { value?: unknown }).value);
      const profile = await userService.rateUser(req.params.id, req.user?.id ?? "", value);
      res.status(200).json(profile);
    } catch (error) {
      next(error);
    }
  },

  async updateProfile(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      if (!req.user?.id) {
        res.status(401).json({ message: "Usuário não autenticado." });
        return;
      }
      const profile = await userService.updateOwnProfile(req.user.id, req.body);
      res.status(200).json(profile);
    } catch (error) {
      next(error);
    }
  },
};
