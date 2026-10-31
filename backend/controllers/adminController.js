const { z } = require("zod");
const Category = require("../models/categoryModel");
const Order = require("../models/orderModel");
const Product = require("../models/productModel");
const User = require("../models/userModel");
const { AppError } = require("../middlewares/error");
const { restockOrderItems } = require("../utils/orderUtils");

const updateUserRoleSchema = z.object({
  role: z.enum(["Admin", "User"]),
});

const updateOrderSchema = z
  .object({
    status: z
      .enum(["Pending", "Processing", "Shipped", "Delivered", "Cancelled"])
      .optional(),
    paymentStatus: z.enum(["Pending", "Paid", "Failed"]).optional(),
  })
  .refine((data) => data.status || data.paymentStatus, {
    message: "At least one order field must be updated",
    path: ["status"],
  });

exports.getDashboard = async (req, res, next) => {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);

  const [
    totalUsers,
    totalProducts,
    totalCategories,
    totalOrders,
    pendingOrders,
    revenueAggregate,
    recentOrders,
    lowStockProducts,
    topCategories,
    salesTrendRaw,
  ] = await Promise.all([
    User.countDocuments({ accountVerified: true }),
    Product.countDocuments({}),
    Category.countDocuments({}),
    Order.countDocuments({}),
    Order.countDocuments({ status: "Pending" }),
    Order.aggregate([
      {
        $match: {
          status: { $ne: "Cancelled" },
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$totalAmount" },
        },
      },
    ]),
    Order.find({})
      .populate("user", "name email")
      .sort({ orderDate: -1 })
      .limit(5)
      .lean(),
    Product.find({
      isActive: true,
      stock: { $lte: 5 },
    })
      .sort({ stock: 1, updatedAt: -1 })
      .limit(5)
      .lean(),
    Product.aggregate([
      {
        $group: {
          _id: "$category",
          totalProducts: { $sum: 1 },
        },
      },
      {
        $lookup: {
          from: "categories",
          localField: "_id",
          foreignField: "_id",
          as: "category",
        },
      },
      {
        $unwind: {
          path: "$category",
          preserveNullAndEmptyArrays: true,
        },
      },
      {
        $project: {
          _id: 0,
          categoryId: "$_id",
          name: "$category.name",
          totalProducts: 1,
        },
      },
      {
        $sort: { totalProducts: -1 },
      },
      {
        $limit: 5,
      },
    ]),
    Order.aggregate([
      {
        $match: {
          orderDate: { $gte: sixMonthsAgo },
          status: { $ne: "Cancelled" },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: "$orderDate" },
            month: { $month: "$orderDate" },
          },
          orders: { $sum: 1 },
          revenue: { $sum: "$totalAmount" },
        },
      },
      {
        $sort: {
          "_id.year": 1,
          "_id.month": 1,
        },
      },
    ]),
  ]);

  const salesTrend = salesTrendRaw.map((entry) => ({
    label: `${entry._id.month}/${entry._id.year}`,
    orders: entry.orders,
    revenue: entry.revenue,
  }));

  res.status(200).json({
    success: true,
    stats: {
      totalUsers,
      totalProducts,
      totalCategories,
      totalOrders,
      pendingOrders,
      totalRevenue: revenueAggregate[0]?.totalRevenue || 0,
    },
    recentOrders,
    lowStockProducts,
    topCategories,
    salesTrend,
  });
};

exports.getUsers = async (req, res, next) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 12, 1), 50);
  const skip = (page - 1) * limit;
  const filter = {};

  if (req.query.search) {
    const keyword = req.query.search.trim();
    filter.$or = [
      { name: { $regex: keyword, $options: "i" } },
      { email: { $regex: keyword, $options: "i" } },
    ];
  }

  const [totalUsers, users] = await Promise.all([
    User.countDocuments(filter),
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    users,
    page,
    totalPages: Math.max(Math.ceil(totalUsers / limit), 1),
    totalUsers,
  });
};

exports.getUserDetails = async (req, res, next) => {
  const [user, orders] = await Promise.all([
    User.findById(req.params.id).lean(),
    Order.find({ user: req.params.id })
      .sort({ orderDate: -1 })
      .limit(10)
      .lean(),
  ]);

  if (!user) {
    return next(new AppError("User not found", 404));
  }

  res.status(200).json({
    success: true,
    user,
    orders,
  });
};

exports.updateUserRole = async (req, res, next) => {
  try {
    const validatedData = updateUserRoleSchema.parse(req.body);
    const user = await User.findById(req.params.id);

    if (!user) {
      return next(new AppError("User not found", 404));
    }

    user.role = validatedData.role;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "User role updated successfully",
      user,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return next(
        new AppError(error.issues.map((issue) => issue.message).join(", "), 400),
      );
    }

    return next(error);
  }
};

exports.getOrders = async (req, res, next) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 12, 1), 50);
  const skip = (page - 1) * limit;
  const filter = {};

  if (req.query.status) {
    filter.status = req.query.status;
  }

  if (req.query.search) {
    const keyword = req.query.search.trim();
    const userIds = await User.find({
      $or: [
        { name: { $regex: keyword, $options: "i" } },
        { email: { $regex: keyword, $options: "i" } },
      ],
    }).distinct("_id");

    filter.user = { $in: userIds };
  }

  const [totalOrders, orders] = await Promise.all([
    Order.countDocuments(filter),
    Order.find(filter)
      .populate("user", "name email")
      .sort({ orderDate: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);

  res.status(200).json({
    success: true,
    orders,
    page,
    totalPages: Math.max(Math.ceil(totalOrders / limit), 1),
    totalOrders,
  });
};

exports.updateOrder = async (req, res, next) => {
  try {
    const validatedData = updateOrderSchema.parse(req.body);
    const order = await Order.findById(req.params.id);

    if (!order) {
      return next(new AppError("Order not found", 404));
    }

    if (validatedData.status) {
      if (order.status === "Delivered" && validatedData.status === "Cancelled") {
        return next(new AppError("Delivered orders cannot be cancelled", 400));
      }

      if (order.status === "Cancelled" && validatedData.status !== "Cancelled") {
        return next(
          new AppError("Cancelled orders cannot be moved to another status", 400),
        );
      }

      if (validatedData.status === "Cancelled" && order.status !== "Cancelled") {
        await restockOrderItems(order.products);
      }

      order.status = validatedData.status;

      if (validatedData.status === "Delivered") {
        order.deliveredAt = new Date();
        if (order.paymentStatus === "Pending") {
          order.paymentStatus = "Paid";
        }
      }
    }

    if (validatedData.paymentStatus) {
      order.paymentStatus = validatedData.paymentStatus;
    }

    await order.save();

    return res.status(200).json({
      success: true,
      message: "Order updated successfully",
      order,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return next(
        new AppError(error.issues.map((issue) => issue.message).join(", "), 400),
      );
    }

    return next(error);
  }
};
