const authRouter = require("express").Router();

const {
  register,
  verifyOtp,
  resendOtp,
  login,
  logout,
  getProfile,
  forgotPassword,
  resetPassword,
  updatePassword,
} = require("../controllers/authController");

const { isAuthenticated } = require("../middlewares/auth");
const { createRateLimiter } = require("../middlewares/rateLimit");

const authLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 10,
  message: "Too many auth requests. Please wait a few minutes and try again.",
});

authRouter.post("/signup", authLimiter, register);
authRouter.post("/verifyotp", authLimiter, verifyOtp);
authRouter.post("/resendotp", authLimiter, resendOtp);
authRouter.post("/signin", authLimiter, login);
authRouter.get("/signout",isAuthenticated, logout);
authRouter.get("/me", isAuthenticated, getProfile);
authRouter.post("/password/forgot", authLimiter, forgotPassword);
authRouter.put("/password/reset/:token", resetPassword);
authRouter.put("/password/update", isAuthenticated, updatePassword);

module.exports = authRouter;
