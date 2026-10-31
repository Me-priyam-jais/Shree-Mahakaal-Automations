const { z } = require("zod");
const User = require("../models/userModel");
const Product = require("../models/productModel");
const { AppError } = require("../middlewares/error");
const { normalizeImageObject } = require("../utils/normalizers");

const updateProfileSchema = z.object({
  name: z.string().trim().min(2, "Name is required").optional(),
  email: z.string().email("A valid email is required").optional(),
});

const addressSchema = z.object({
  street: z.string().trim().min(1, "Street is required"),
  city: z.string().trim().min(1, "City is required"),
  state: z.string().trim().min(1, "State is required"),
  zipCode: z.string().trim().min(1, "Zip code is required"),
  country: z.string().trim().min(1, "Country is required"),
});

const cartSchema = z.object({
  productId: z.string().trim().min(1, "Product is required"),
  count: z.coerce
    .number()
    .int()
    .min(1, "Quantity must be at least 1")
    .max(20, "Quantity cannot be more than 20"),
});

exports.updateProfile = async (req, res, next) => {
  try {
    const validatedData = updateProfileSchema.parse(req.body);
    const user = await User.findById(req.user._id);

    if (validatedData.email && validatedData.email !== user.email) {
      const existingUser = await User.findOne({
        email: validatedData.email,
        accountVerified: true,
        _id: { $ne: user._id },
      });

      if (existingUser) {
        return next(new AppError("Another account already uses this email", 400));
      }
    }

    Object.assign(user, validatedData);

    if (req.body.avatar !== undefined || req.body.avatarUrl !== undefined) {
      user.avatar =
        normalizeImageObject(req.body.avatar || req.body.avatarUrl) || undefined;
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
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

exports.updateAddress = async (req, res, next) => {
  try {
    const validatedData = addressSchema.parse(req.body);
    const user = await User.findById(req.user._id);

    user.address = validatedData;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Address updated successfully",
      address: user.address,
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

exports.getCart = async (req, res, next) => {
  const user = await User.findById(req.user._id)
    .populate({
      path: "cart.productId",
      populate: {
        path: "category",
        select: "name image",
      },
    })
    .lean();

  const items = user.cart
    .filter((item) => !item.bought && item.productId)
    .map((item) => ({
      product: item.productId,
      productId: item.productId._id,
      count: item.count,
      subtotal: item.productId.price * item.count,
    }));

  const summary = items.reduce(
    (accumulator, item) => {
      accumulator.totalQuantity += item.count;
      accumulator.totalAmount += item.subtotal;
      return accumulator;
    },
    {
      totalQuantity: 0,
      totalAmount: 0,
    },
  );

  res.status(200).json({
    success: true,
    items,
    summary,
  });
};

exports.addToCart = async (req, res, next) => {
  try {
    const validatedData = cartSchema.parse(req.body);
    const product = await Product.findById(validatedData.productId);

    if (!product || !product.isActive) {
      return next(new AppError("Product not found", 404));
    }

    if (product.stock < validatedData.count) {
      return next(new AppError("Requested quantity exceeds available stock", 400));
    }

    const user = await User.findById(req.user._id);
    const existingItem = user.cart.find(
      (item) =>
        String(item.productId) === validatedData.productId && item.bought === false,
    );

    if (existingItem) {
      const updatedCount = existingItem.count + validatedData.count;

      if (updatedCount > product.stock) {
        return next(new AppError("Requested quantity exceeds available stock", 400));
      }

      existingItem.count = updatedCount;
    } else {
      user.cart.push({
        productId: validatedData.productId,
        count: validatedData.count,
        bought: false,
      });
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "Product added to cart",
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

exports.updateCartItem = async (req, res, next) => {
  try {
    const validatedData = z
      .object({
        count: z.coerce
          .number()
          .int()
          .min(1, "Quantity must be at least 1")
          .max(20, "Quantity cannot be more than 20"),
      })
      .parse(req.body);

    const product = await Product.findById(req.params.productId);
    if (!product || !product.isActive) {
      return next(new AppError("Product not found", 404));
    }

    if (product.stock < validatedData.count) {
      return next(new AppError("Requested quantity exceeds available stock", 400));
    }

    const user = await User.findById(req.user._id);
    const existingItem = user.cart.find(
      (item) =>
        String(item.productId) === req.params.productId && item.bought === false,
    );

    if (!existingItem) {
      return next(new AppError("Cart item not found", 404));
    }

    existingItem.count = validatedData.count;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Cart updated successfully",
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

exports.removeCartItem = async (req, res, next) => {
  const user = await User.findById(req.user._id);
  const initialLength = user.cart.length;

  user.cart = user.cart.filter(
    (item) => String(item.productId) !== req.params.productId,
  );

  if (user.cart.length === initialLength) {
    return next(new AppError("Cart item not found", 404));
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: "Item removed from cart",
  });
};

exports.clearCart = async (req, res, next) => {
  const user = await User.findById(req.user._id);
  user.cart = [];
  await user.save();

  res.status(200).json({
    success: true,
    message: "Cart cleared successfully",
  });
};

exports.getFavourites = async (req, res, next) => {
  const user = await User.findById(req.user._id)
    .populate({
      path: "favourites",
      populate: {
        path: "category",
        select: "name image",
      },
    })
    .lean();

  res.status(200).json({
    success: true,
    favourites: user.favourites.filter(Boolean),
  });
};

exports.addFavourite = async (req, res, next) => {
  const product = await Product.findById(req.params.productId);

  if (!product || !product.isActive) {
    return next(new AppError("Product not found", 404));
  }

  const user = await User.findById(req.user._id);
  const isAlreadyFavourite = user.favourites.some(
    (favouriteId) => String(favouriteId) === req.params.productId,
  );

  if (!isAlreadyFavourite) {
    user.favourites.push(req.params.productId);
    await user.save();
  }

  res.status(200).json({
    success: true,
    message: "Product added to favourites",
  });
};

exports.removeFavourite = async (req, res, next) => {
  const user = await User.findById(req.user._id);
  const initialLength = user.favourites.length;

  user.favourites = user.favourites.filter(
    (favouriteId) => String(favouriteId) !== req.params.productId,
  );

  if (user.favourites.length === initialLength) {
    return next(new AppError("Favourite product not found", 404));
  }

  await user.save();

  res.status(200).json({
    success: true,
    message: "Product removed from favourites",
  });
};
