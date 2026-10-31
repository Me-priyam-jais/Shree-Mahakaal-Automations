const adminRouter = require("express").Router();
const {
  getDashboard,
  getOrders,
  getUserDetails,
  getUsers,
  updateOrder,
  updateUserRole,
} = require("../controllers/adminController");
const { isAuthenticated, isAuthorised } = require("../middlewares/auth");

adminRouter.use(isAuthenticated, isAuthorised("Admin"));

adminRouter.get("/dashboard", getDashboard);
adminRouter.get("/users", getUsers);
adminRouter.get("/users/:id", getUserDetails);
adminRouter.patch("/users/:id/role", updateUserRole);
adminRouter.get("/orders", getOrders);
adminRouter.patch("/orders/:id", updateOrder);

module.exports = adminRouter;
