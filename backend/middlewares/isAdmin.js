const { AppError } = require("./error");

const isAdmin = (req, res, next) => {
  try {
    if (!req.user) {
      return next(new AppError("User not authenticated", 401));
    }

    if (req.user.role !== "Admin") {
      return next(
        new AppError(
          `Only admins can access this resource. Your role: ${req.user.role}`,
          403,
        ),
      );
    }

    next();
  } catch (error) {
    next(error);
  }
};

module.exports = isAdmin;
