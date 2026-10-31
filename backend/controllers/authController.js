const { AppError } = require("../middlewares/error");
const User = require("../models/userModel");
const { z } = require("zod");
const bcrypt = require("bcryptjs");
const crypto = require("node:crypto");
const sendEmail = require("../utils/sendEmail");

const registerSchema = z.object({
    name: z.string().trim().min(1, "Name is required").optional(),
    firstName: z.string().trim().min(1, "First name is required").optional(),
    email: z.string().email("Invalid email format"),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(16, "Password must be at most 16 characters"),
    confirmPassword: z.string().min(1, "Confirm password is required"),
  })
  .refine((data) => data.name || data.firstName, {
    message: "Name is required",
    path: ["name"],
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Password and confirm password do not match",
    path: ["confirmPassword"],
  });

exports.register = async (req, res, next) => {
  try {
    const validatedData = registerSchema.parse(req.body);
    const { email, password } = validatedData;
    const name = validatedData.name || validatedData.firstName;

    const existingUser = await User.find({
      email,
    }).sort({ createdAt: -1, _id: -1 });
    if (existingUser[0] && existingUser[0].accountVerified) {
      return next(new AppError(`An account already exists with ${email}`, 400));
    }
    if (existingUser.length >= 5) {
      return next(
        new AppError(
          "You have tried to sign up maximum number of times please try again later.",
          400,
        ),
      );
    }
    const hashedPassword = await bcrypt.hash(password, 10);

    const user = new User({
      name,
      email,
      password: hashedPassword,
      role: "User",
    });

    const verificationCode = user.generateVerificationCode();
    await user.save();

    try {
      await sendEmail({
        email: user.email,
        subject: "Account Verification",
        message: `Your verification code is: ${verificationCode}. It will expire in 15 minutes.`,
      });
    } catch (emailError) {
      console.error("Email sending failed:", emailError);
      // Don't fail registration if email fails, but log it
    }

    return res.status(200).json({
      success: true,
      message:
        "User registered successfully. Please check your email for verification code.",
      email: user.email,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err) => err.message).join(", ");
      return next(new AppError(errorMessages, 400));
    }
    next(error);
  }
};

const verifyOtpSchema = z.object({
  email: z.string().email("Invalid email format"),
  otp: z.string().length(6, "OTP must be 6 digits"),
});

exports.verifyOtp = async (req, res, next) => {
  try {
    const validatedData = verifyOtpSchema.parse(req.body);
    const { email, otp } = validatedData;

    const user = await User.find({ email }).sort({ createdAt: -1, _id: -1 });
    if (!user) {
      return next(new AppError("User not found", 404));
    }

    if (user[0].accountVerified) {
      return next(new AppError("Account already verified", 400));
    }

    if (
      user[0].verificationCode !== Number(otp) ||
      Date.now() > user[0].verificationCodeExpire
    ) {
      return next(new AppError("Invalid or expired OTP", 400));
    }

    user[0].accountVerified = true;
    user[0].verificationCode = undefined;
    user[0].verificationCodeExpire = undefined;
    await user[0].save();
    await User.deleteMany({
      email: email,
      accountVerified: false,
    });

    res.status(200).json({
      success: true,
      message: "Account verified successfully",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err) => err.message).join(", ");
      return next(new AppError(errorMessages, 400));
    }
    next(error);
  }
};

const resendOtpSchema = z.object({
  email: z.string().email("Invalid email format"),
});

exports.resendOtp = async (req, res, next) => {
  try {
    const validatedData = resendOtpSchema.parse(req.body);
    const { email } = validatedData;

    const user = await User.findOne({ email }).sort({ _id: -1 });
    if (!user) {
      return next(new AppError("User not found", 404));
    }

    if (user.accountVerified) {
      return next(new AppError("Account is already verified", 400));
    }

    const verificationCode = user.generateVerificationCode();
    await user.save();

    await sendEmail({
      email: user.email,
      subject: "Resend Account Verification",
      message: `Your new verification code is: ${verificationCode}. It will expire in 15 minutes.`,
    });

    return res.status(200).json({
      success: true,
      message: "A new verification code has been sent to your email.",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err) => err.message).join(", ");
      return next(new AppError(errorMessages, 400));
    }
    next(error);
  }
};

const loginSchema = z.object({
  email: z.string().email("Invalid email format"),
  password: z.string().min(1, "Password is required"),
});

exports.login = async (req, res, next) => {
  try {
    const validatedData = loginSchema.parse(req.body);
    const { email, password } = validatedData;

    const user = await User.findOne({
      email,
      accountVerified: true,
    })
      .select("+password")
      .sort({ createdAt: -1, _id: -1 });

    if (!user) {
      return next(new AppError("Invalid email or password", 401));
    }

    const isPasswordMatched = await bcrypt.compare(password, user.password);
    if (!isPasswordMatched) {
      return next(new AppError("Invalid email or password", 401));
    }

    const token = user.generateToken();

    res
      .status(200)
      .cookie("token", token, {
        expires: new Date(
          Date.now() + process.env.COOKIE_EXPIRE * 24 * 60 * 60 * 1000,
        ),
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
      })
      .json({
        success: true,
        message: "Logged in successfully",
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err) => err.message).join(", ");
      return next(new AppError(errorMessages, 400));
    }
    next(error);
  }
};

exports.logout = async (req, res, next) => {
  res
    .status(200)
    .cookie("token", null, {
      expires: new Date(Date.now()),
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
    })
    .json({
      success: true,
      message: "Logged out successfully",
    });
};

exports.getProfile = async (req, res, next) => {
  const user = await User.findById(req.user._id);
  res.status(200).json({
    success: true,
    user,
  });
};

const forgotPasswordSchema = z.object({
  email: z.string().email("Invalid email format"),
});

exports.forgotPassword = async (req, res, next) => {
  try {
    const validatedData = forgotPasswordSchema.parse(req.body);
    const { email } = validatedData;

    const user = await User.findOne({ email, accountVerified: true }).sort({
      createdAt: -1,
      _id: -1,
    });
    if (!user) {
      return next(new AppError("User not found", 404));
    }

    const resetToken = user.getResetPasswordToken();
    await user.save();

    // Send reset email
    try {
      await sendEmail({
        email: user.email,
        subject: "Password Reset",
        message: `Your password reset token is: ${resetToken}. It will expire in 15 minutes.`,
      });
    } catch (emailError) {
      console.error("Email sending failed:", emailError);
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save();
      return next(new AppError("Email could not be sent", 500));
    }

    res.status(200).json({
      success: true,
      message: "Password reset token sent to email",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err) => err.message).join(", ");
      return next(new AppError(errorMessages, 400));
    }
    next(error);
  }
};

const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(16, "Password must be at most 16 characters"),
    confirmPassword: z.string().min(1, "Confirm password is required"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Password and confirm password do not match",
    path: ["confirmPassword"],
  });

exports.resetPassword = async (req, res, next) => {
  try {
    const validatedData = resetPasswordSchema.parse(req.body);
    const { password } = validatedData;
    const resetPasswordToken = crypto
      .createHash("sha256")
      .update(req.params.token)
      .digest("hex");

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return next(new AppError("Invalid or expired reset token", 400));
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    user.password = hashedPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password reset successfully",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err) => err.message).join(", ");
      return next(new AppError(errorMessages, 400));
    }
    next(error);
  }
};

const updatePasswordSchema = z
  .object({
    oldPassword: z.string().min(1, "Old password is required"),
    newPassword: z
      .string()
      .min(8, "New password must be at least 8 characters")
      .max(16, "New password must be at most 16 characters"),
    confirmPassword: z.string().min(1, "Confirm password is required"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "New password and confirm password do not match",
    path: ["confirmPassword"],
  });

exports.updatePassword = async (req, res, next) => {
  try {
    const validatedData = updatePasswordSchema.parse(req.body);
    const { oldPassword, newPassword } = validatedData;

    const user = await User.findById(req.user._id).select("+password");
    const isPasswordMatched = await bcrypt.compare(oldPassword, user.password);
    if (!isPasswordMatched) {
      return next(new AppError("Old password is incorrect", 400));
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    user.password = hashedPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      const errorMessages = error.issues.map((err) => err.message).join(", ");
      return next(new AppError(errorMessages, 400));
    }
    next(error);
  }
};
