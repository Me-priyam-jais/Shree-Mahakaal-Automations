const orderRouter = require("express").Router();
const {
  cancelOrder,
  createOrder,
  getMyOrders,
  getOrderById,
} = require("../controllers/orderController");
const { isAuthenticated } = require("../middlewares/auth");

orderRouter.use(isAuthenticated);

orderRouter.post("/", createOrder);
orderRouter.get("/my", getMyOrders);
orderRouter.get("/:id", getOrderById);
orderRouter.patch("/:id/cancel", cancelOrder);

module.exports = orderRouter;
