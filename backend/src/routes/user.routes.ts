
import { Router } from "express";
import { authenticate } from "../middlewares/auth.middleware.js";
import { uploadAvatar } from "../middlewares/avatar.middleware.js";
import {
  getProfile,
  updateProfile,
  changePassword,
  updateDailyNorm,
  updateAvatar,
} from "../controllers/user.controller.js";

const router = Router();

// All user routes require authentication
router.use(authenticate);

router.get("/profile", getProfile);
router.patch("/profile", updateProfile);
router.patch("/password", changePassword);
router.patch("/daily-norm", updateDailyNorm);
router.patch("/avatar", uploadAvatar, updateAvatar);

export default router;
