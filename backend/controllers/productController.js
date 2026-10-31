const mongoose = require("mongoose");
const { z } = require("zod");
const Product = require("../models/productModel");
const Category = require("../models/categoryModel");
const Review = require("../models/reviewModel");
const Order = require("../models/orderModel");
const { CATEGORY_OPTIONS } = require("../constants/categories");
const { AppError } = require("../middlewares/error");
const { uploadImages } = require("../utils/cloudinary");
const {
  normalizeImageArray,
  normalizeSpecifications,
  normalizeStringArray,
} = require("../utils/normalizers");

const productSchema = z.object({
  title: z.string().trim().min(2, "Title is required"),
  description: z
    .string()
    .trim()
    .min(20, "Description must be at least 20 characters"),
  price: z.coerce.number().min(0, "Price cannot be negative"),
  category: z.string().trim().min(1, "Category is required"),
  brand: z.string().trim().min(1, "Brand is required"),
  model: z.string().trim().optional(),
  stock: z.coerce.number().int().min(0, "Stock cannot be negative"),
  isActive: z.coerce.boolean().optional(),
});

const reviewSchema = z.object({
  rating: z.coerce
    .number()
    .int("Rating must be a whole number")
    .min(1, "Rating must be at least 1")
    .max(5, "Rating must be at most 5"),
  comment: z.string().trim().max(1000).optional(),
});

const normalizeCategoryInput = (value) => String(value || "").trim();

const toFolderSlug = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "uncategorized";

const getProductUploadFolder = (category) => {
  const baseFolder =
    process.env.CLOUDINARY_PRODUCT_FOLDER ||
    "shree-mahakaal-automations/products";

  return `${baseFolder}/${toFolderSlug(category?.name)}`;
};

const buildProductPayload = (body, validatedData, uploadedImages = []) => {
  const payload = { ...validatedData };

  if (
    uploadedImages.length ||
    body.images !== undefined ||
    body.imageUrls !== undefined
  ) {
    payload.images = [
      ...normalizeImageArray(body.images || body.imageUrls),
      ...uploadedImages,
    ];
  }

  if (body.features !== undefined) {
    payload.features = normalizeStringArray(body.features);
  }

  if (body.compatibility !== undefined) {
    payload.compatibility = normalizeStringArray(body.compatibility);
  }

  if (body.specifications !== undefined) {
    payload.specifications = normalizeSpecifications(body.specifications);
  }

  return payload;
};

const getReviewSummary = async (productId) => {
  const objectId = new mongoose.Types.ObjectId(productId);

  const [aggregateSummary, breakdown] = await Promise.all([
    Review.aggregate([
      {
        $match: {
          product: objectId,
        },
      },
      {
        $group: {
          _id: "$product",
          averageRating: { $avg: "$rating" },
          totalReviews: { $sum: 1 },
        },
      },
    ]),
    Review.aggregate([
      {
        $match: {
          product: objectId,
        },
      },
      {
        $group: {
          _id: "$rating",
          count: { $sum: 1 },
        },
      },
      {
        $sort: { _id: -1 },
      },
    ]),
  ]);

  const stats = aggregateSummary[0] || { averageRating: 0, totalReviews: 0 };
  const breakdownMap = new Map(
    breakdown.map((entry) => [Number(entry._id), entry.count]),
  );

  return {
    averageRating: Number((stats.averageRating || 0).toFixed(1)),
    totalReviews: stats.totalReviews || 0,
    breakdown: [5, 4, 3, 2, 1].map((rating) => ({
      rating,
      count: breakdownMap.get(rating) || 0,
    })),
  };
};

const attachReviewSummaries = async (products) => {
  if (!products.length) {
    return [];
  }

  const productIds = products.map((product) => product._id);
  const summaries = await Review.aggregate([
    {
      $match: {
        product: { $in: productIds },
      },
    },
    {
      $group: {
        _id: "$product",
        averageRating: { $avg: "$rating" },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  const summaryMap = new Map(
    summaries.map((summary) => [
      String(summary._id),
      {
        averageRating: Number((summary.averageRating || 0).toFixed(1)),
        totalReviews: summary.totalReviews || 0,
      },
    ]),
  );

  return products.map((product) => ({
    ...product,
    reviewSummary: summaryMap.get(String(product._id)) || {
      averageRating: 0,
      totalReviews: 0,
    },
  }));
};

const ensureCategoryExists = async (categoryId) => {
  const normalizedValue = normalizeCategoryInput(categoryId);

  if (!normalizedValue) {
    throw new AppError("Category is required", 400);
  }

  if (mongoose.Types.ObjectId.isValid(normalizedValue)) {
    const category = await Category.findById(normalizedValue);

    if (!category) {
      throw new AppError("Selected category does not exist", 404);
    }

    return category;
  }

  if (!CATEGORY_OPTIONS.includes(normalizedValue)) {
    throw new AppError(
      `Category must be one of: ${CATEGORY_OPTIONS.join(", ")}`,
      400,
    );
  }

  let category = await Category.findOne({ name: normalizedValue });

  if (!category) {
    category = await Category.create({
      name: normalizedValue,
      isActive: true,
    });
  } else if (!category.isActive) {
    category.isActive = true;
    await category.save();
  }

  return category;
};

exports.getProducts = async (req, res, next) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || 9, 1), 24);
  const skip = (page - 1) * limit;
  const includeInactive =
    req.query.includeInactive === "true" && req.user?.role === "Admin";
  const filter = includeInactive ? {} : { isActive: true };

  if (req.query.category) {
    filter.category = req.query.category;
  }

  if (req.query.minPrice || req.query.maxPrice) {
    filter.price = {};

    if (req.query.minPrice) {
      filter.price.$gte = Number(req.query.minPrice);
    }

    if (req.query.maxPrice) {
      filter.price.$lte = Number(req.query.maxPrice);
    }
  }

  if (req.query.search) {
    const keyword = req.query.search.trim();

    filter.$or = [
      { title: { $regex: keyword, $options: "i" } },
      { brand: { $regex: keyword, $options: "i" } },
      { model: { $regex: keyword, $options: "i" } },
      {
        features: {
          $elemMatch: {
            $regex: keyword,
            $options: "i",
          },
        },
      },
    ];
  }

  const sortMap = {
    newest: { createdAt: -1 },
    "price-asc": { price: 1 },
    "price-desc": { price: -1 },
    "stock-desc": { stock: -1 },
    "brand-asc": { brand: 1 },
  };

  const sort = sortMap[req.query.sort] || sortMap.newest;

  const [totalProducts, products] = await Promise.all([
    Product.countDocuments(filter),
    Product.find(filter)
      .populate("category", "name image isActive")
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
  ]);

  const enrichedProducts = await attachReviewSummaries(products);

  res.status(200).json({
    success: true,
    page,
    totalPages: Math.max(Math.ceil(totalProducts / limit), 1),
    totalProducts,
    products: enrichedProducts,
  });
};

exports.getFeaturedProducts = async (req, res, next) => {
  const products = await Product.find({
    isActive: true,
    stock: { $gt: 0 },
  })
    .populate("category", "name image")
    .sort({ createdAt: -1 })
    .limit(12)
    .lean();

  const enrichedProducts = await attachReviewSummaries(products);

  enrichedProducts.sort((left, right) => {
    if (
      right.reviewSummary.averageRating !== left.reviewSummary.averageRating
    ) {
      return (
        right.reviewSummary.averageRating - left.reviewSummary.averageRating
      );
    }

    if (right.reviewSummary.totalReviews !== left.reviewSummary.totalReviews) {
      return right.reviewSummary.totalReviews - left.reviewSummary.totalReviews;
    }

    return new Date(right.createdAt) - new Date(left.createdAt);
  });

  res.status(200).json({
    success: true,
    products: enrichedProducts.slice(0, 6),
  });
};

exports.getProduct = async (req, res, next) => {
  const product = await Product.findById(req.params.id)
    .populate("category", "name description image isActive")
    .lean();

  if (!product || (!product.isActive && req.user?.role !== "Admin")) {
    return next(new AppError("Product not found", 404));
  }

  const [reviews, reviewSummary, relatedProducts] = await Promise.all([
    Review.find({ product: product._id })
      .populate("user", "name avatar")
      .sort({ createdAt: -1 })
      .lean(),
    getReviewSummary(product._id),
    Product.find({
      category: product.category?._id || product.category,
      _id: { $ne: product._id },
      isActive: true,
    })
      .populate("category", "name image")
      .sort({ createdAt: -1 })
      .limit(4)
      .lean(),
  ]);

  const enrichedRelatedProducts = await attachReviewSummaries(relatedProducts);

  res.status(200).json({
    success: true,
    product: {
      ...product,
      reviewSummary,
    },
    reviews,
    relatedProducts: enrichedRelatedProducts,
  });
};

exports.getProductReviews = async (req, res, next) => {
  const product = await Product.findById(req.params.id).select(
    "_id title isActive",
  );

  if (!product || (!product.isActive && req.user?.role !== "Admin")) {
    return next(new AppError("Product not found", 404));
  }

  const reviews = await Review.find({ product: product._id })
    .populate("user", "name avatar")
    .sort({ createdAt: -1 })
    .lean();

  const reviewSummary = await getReviewSummary(product._id);

  res.status(200).json({
    success: true,
    product: {
      _id: product._id,
      title: product.title,
    },
    reviewSummary,
    reviews,
  });
};

exports.createProduct = async (req, res, next) => {
  const handleError = (error) => {
    if (typeof next !== "function") {
      return next(error);
    }

    const statusCode = error?.statusCode || 500;

    return res.status(statusCode).json({
      success: false,
      message: error?.message || "Something went wrong",
    });
  };

  try {
    const validatedData = productSchema.parse(req.body);
    const category = await ensureCategoryExists(validatedData.category);
    validatedData.category = String(category._id);
    const uploadedImages = await uploadImages(
      req.files,
      getProductUploadFolder(category),
    );
    const payload = buildProductPayload(
      req.body,
      validatedData,
      uploadedImages,
    );
    const product = await Product.create(payload);

    return res.status(201).json({
      success: true,
      message: "Product created successfully",
      product,
    });
  } catch (error) {
    console.log(error);
    if (error instanceof z.ZodError) {
      return handleError(
        new AppError(
          error.issues.map((issue) => issue.message).join(", "),
          400,
        ),
      );
    }

    return handleError(error);
  }
};

exports.updateProduct = async (req, res, next) => {
  try {
    const validatedData = productSchema.partial().parse(req.body);
    const product = await Product.findById(req.params.id);

    if (!product) {
      return next(new AppError("Product not found", 404));
    }

    const category = validatedData.category
      ? await ensureCategoryExists(validatedData.category)
      : await ensureCategoryExists(product.category);
    if (validatedData.category) {
      validatedData.category = String(category._id);
    }

    const uploadedImages = await uploadImages(
      req.files,
      getProductUploadFolder(category),
    );
    const payload = buildProductPayload(
      req.body,
      validatedData,
      uploadedImages,
    );
    Object.assign(product, payload);
    await product.save();

    return res.status(200).json({
      success: true,
      message: "Product updated successfully",
      product,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return next(
        new AppError(
          error.issues.map((issue) => issue.message).join(", "),
          400,
        ),
      );
    }

    return next(error);
  }
};

exports.deleteProduct = async (req, res, next) => {
  const product = await Product.findById(req.params.id);

  if (!product) {
    return next(new AppError("Product not found", 404));
  }

  product.isActive = false;
  await product.save();

  res.status(200).json({
    success: true,
    message: "Product archived successfully",
  });
};

exports.upsertReview = async (req, res, next) => {
  try {
    const validatedData = reviewSchema.parse(req.body);
    const product = await Product.findById(req.params.id);

    if (!product || !product.isActive) {
      return next(new AppError("Product not found", 404));
    }

    const images = normalizeImageArray(req.body.images);
    const isVerified = Boolean(
      await Order.exists({
        user: req.user._id,
        status: { $ne: "Cancelled" },
        "products.productId": product._id,
      }),
    );

    let review = await Review.findOne({
      user: req.user._id,
      product: product._id,
    });

    if (!review) {
      review = await Review.create({
        user: req.user._id,
        product: product._id,
        rating: validatedData.rating,
        comment: validatedData.comment,
        images,
        isVerified,
      });
    } else {
      review.rating = validatedData.rating;
      review.comment = validatedData.comment;
      review.images = images;
      review.isVerified = isVerified;
      await review.save();
    }

    const reviewSummary = await getReviewSummary(product._id);

    return res.status(200).json({
      success: true,
      message: "Review saved successfully",
      review,
      reviewSummary,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return next(
        new AppError(
          error.issues.map((issue) => issue.message).join(", "),
          400,
        ),
      );
    }

    return next(error);
  }
};

exports.deleteReview = async (req, res, next) => {
  const review = await Review.findById(req.params.reviewId);

  if (!review) {
    return next(new AppError("Review not found", 404));
  }

  const isOwner = String(review.user) === String(req.user._id);
  const isAdmin = req.user.role === "Admin";

  if (!isOwner && !isAdmin) {
    return next(new AppError("You are not allowed to delete this review", 403));
  }

  await review.deleteOne();

  const reviewSummary = await getReviewSummary(review.product);

  res.status(200).json({
    success: true,
    message: "Review deleted successfully",
    reviewSummary,
  });
};
