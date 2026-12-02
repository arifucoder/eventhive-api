import type { Request, Response } from "express";
import { sendResponse } from "../../utils/sendResponse.js";
import { authService } from "./auth.service.js";

const signup = async (req: Request, res: Response): Promise<void> => {
  const user = await authService.signupUser(req.body);
  sendResponse(res, 201, "User registered successfully", user);
};

export const authController = {
  signup,
};
