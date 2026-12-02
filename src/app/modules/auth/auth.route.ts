import { Router } from "express";
import { validate } from "../../middleware/validate.middleware.js";
import { authController } from "./auth.controller.js";
import { signupSchema } from "./auth.validation.js";

const router = Router();

router.post("/signup", validate({ body: signupSchema }), authController.signup);

export const authRoutes = router;
