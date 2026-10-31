const { z } = require("zod");
const Order = require("../models/orderModel");
const Product = require("../models/productModel");
const User = require("../models/userModel");
const { AppError } = require("../middlewares/error");
const { restockOrderItems } = require("../utils/orderUtils");

const shippingAddressSchema = z.object({
  street: z.string().trim().min(1, "Street is required"),
  city: z.string().trim().min(1, "City is required"),
  state: z.string().trim().min(1, "State is required"),
  zipCode: z.string().trim().min(1, "Zip code is required"),
  country: z.string().trim().min(1, "Country is required"),
});

const createOrderSchema = z.object({
  products: z
    .array(
      z.object({
        productId: z.string().trim().min(1, "Product is required"),
        quantity: z.coerce.number().int().min(1, "Quantity must be at least 1"),
      }),
    )
    .optional(),
  shippingAddress: shippingAddressSchema,
  paymentMethod: z.string().trim().min(1).optional().default("Cash on Delivery"),
});

const prepareOrderItems = async (items) => {
  const mergedItems = items.reduce((accumulator, item) => {
    const key = String(item.productId);
    const existingQuantity = accumulator.get(key) || 0;
    accumulator.set(key, existingQuantity + Number(item.quantity));
    return accumulator;
  }, new Map());

  const productIds = Array.from(mergedItems.keys());
  const products = await Product.find({
    _id: { $in: productIds },
  });

  const productMap = new Map(
    products.map((product) => [String(product._id), product]),
  );

  const orderItems = [];
  const stockUpdates = [];
  let totalAmount = 0;

  for (const [productId, quantity] of mergedItems.entries()) {
    const product = productMap.get(productId);

    if (!product || !product.isActive) {
      throw new AppError("One or more selected products are unavailable", 400);
    }

    if (product.stock < quantity) {
      throw new AppError(
        `Only ${product.stock} unit(s) left for ${product.title}`,
        400,
      );
    }

    orderItems.push({
      product: {
        title: product.title,
        price: product.price,
        image: product.images?.[0]?.url || "",
      },
      productId: product._id,
      quantity,
      price: product.price,
    });

    stockUpdates.push({ product, quantity });
    totalAmount += product.price * quantity;
  }

  return { orderItems, totalAmount, orderedProductIds: productIds, stockUpdates };
};

exports.createOrder = async (req, res, next) => {
  try {
    const validatedData = createOrderSchema.parse(req.body);
    const user = await User.findById(req.user._id);

    const itemsFromRequest =
      validatedData.products?.length > 0
        ? validatedData.products
        : user.cart
            .filter((item) => !item.bought)
            .map((item) => ({
              productId: item.productId,
              quantity: item.count,
            }));

    if (!itemsFromRequest.length) {
      return next(new AppError("Your cart is empty", 400));
    }

    const { orderItems, totalAmount, orderedProductIds, stockUpdates } =
      await prepareOrderItems(itemsFromRequest);

    try {
      for (const stockUpdate of stockUpdates) {
        stockUpdate.product.stock -= stockUpdate.quantity;
        await stockUpdate.product.save();
      }

      const order = await Order.create({
        user: req.user._id,
        products: orderItems,
        totalAmount,
        shippingAddress: validatedData.shippingAddress,
        paymentMethod: validatedData.paymentMethod,
      });

      user.address = validatedData.shippingAddress;
      user.cart = user.cart.filter(
        (item) => !orderedProductIds.includes(String(item.productId)),
      );
      await user.save();

      return res.status(201).json({
        success: true,
        message: "Order placed successfully",
        order,
      });
    } catch (error) {
      for (const stockUpdate of stockUpdates) {
        stockUpdate.product.stock += stockUpdate.quantity;
        await stockUpdate.product.save();
      }

      throw error;
    }
  } catch (error) {
    if (error instanceof z.ZodError) {
      return next(
        new AppError(error.issues.map((issue) => issue.message).join(", "), 400),
      );
    }

    return next(error);
  }
};

exports.getMyOrders = async (req, res, next) => {
  const orders = await Order.find({ user: req.user._id })
    .sort({ orderDate: -1 })
    .lean();

  res.status(200).json({
    success: true,
    count: orders.length,
    orders,
  });
};

exports.getOrderById = async (req, res, next) => {
  const order = await Order.findById(req.params.id).populate("user", "name email");

  if (!order) {
    return next(new AppError("Order not found", 404));
  }

  const isOwner = String(order.user._id) === String(req.user._id);
  const isAdmin = req.user.role === "Admin";

  if (!isOwner && !isAdmin) {
    return next(new AppError("You are not allowed to view this order", 403));
  }

  res.status(200).json({
    success: true,
    order,
  });
};

exports.cancelOrder = async (req, res, next) => {
  const order = await Order.findById(req.params.id);

  if (!order) {
    return next(new AppError("Order not found", 404));
  }

  if (String(order.user) !== String(req.user._id)) {
    return next(new AppError("You are not allowed to cancel this order", 403));
  }

  if (order.status === "Delivered") {
    return next(new AppError("Delivered orders cannot be cancelled", 400));
  }

  if (order.status === "Cancelled") {
    return next(new AppError("Order is already cancelled", 400));
  }

  await restockOrderItems(order.products);

  order.status = "Cancelled";
  if (order.paymentStatus === "Pending") {
    order.paymentStatus = "Failed";
  }

  await order.save();

  res.status(200).json({
    success: true,
    message: "Order cancelled successfully",
    order,
  });
};
