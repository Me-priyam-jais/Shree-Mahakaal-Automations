const jwt = require("jsonwebtoken");
const { AppError } = require("../middlewares/error");
const User = require("../models/userModel");

const getTokenFromRequest = (req) => {
  let token = req.cookies.token;

  if (!token && req.headers.authorization) {
    const [scheme, credentials] = req.headers.authorization.split(" ");
    if (scheme === "Bearer" && credentials) {
      token = credentials;
    }
  }

  return token;
};

const isAuthenticated = async (req, res, next) => {
  try {
    const token = getTokenFromRequest(req);

    if (!token) {
      return next(
        new AppError("User is not authenticated. Please log in.", 401),
      );
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
    req.user = await User.findById(decoded.id);

    if (!req.user) {
      return next(new AppError("User not found", 404));
    }

    next();
  } catch (error) {
    next(error); // Pass to error handler
  }
};

const attachUserIfAuthenticated = async (req, res, next) => {
  try {
    const token = getTokenFromRequest(req);

    if (!token) {
      return next();
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET_KEY);
    req.user = await User.findById(decoded.id);

    return next();
  } catch (error) {
    return next();
  }
};

const isAuthorised = (...roles) => {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return next(new AppError("User not authenticated", 401));
      }

      if (!roles.includes(req.user.role)) {
        return next(
          new AppError(
            `User with role ${req.user.role} is not authorized to perform this action.`,
            403,
          ),
        );
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};

module.exports = { attachUserIfAuthenticated, isAuthenticated, isAuthorised };
