const { z } = require("zod");
const Category = require("../models/categoryModel");
const Product = require("../models/productModel");
const { CATEGORY_OPTIONS } = require("../constants/categories");
const { AppError } = require("../middlewares/error");
const { uploadImage } = require("../utils/cloudinary");
const { normalizeImageObject } = require("../utils/normalizers");

const categorySchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name is required")
    .refine((value) => CATEGORY_OPTIONS.includes(value), {
      message: `Category must be one of: ${CATEGORY_OPTIONS.join(", ")}`,
    }),
  description: z.string().trim().max(400).optional(),
  isActive: z.coerce.boolean().optional(),
});

exports.getCategories = async (req, res, next) => {
  const includeInactive =
    req.query.includeInactive === "true" && req.user?.role === "Admin";
  const filter = includeInactive ? {} : { isActive: true };

  const [categories, productCounts] = await Promise.all([
    Category.find(filter).sort({ createdAt: -1 }).lean(),
    Product.aggregate([
      {
        $match: {
          isActive: true,
        },
      },
      {
        $group: {
          _id: "$category",
          productCount: { $sum: 1 },
        },
      },
    ]),
  ]);

  const countsMap = new Map(
    productCounts.map((entry) => [String(entry._id), entry.productCount]),
  );

  const enrichedCategories = categories.map((category) => ({
    ...category,
    productCount: countsMap.get(String(category._id)) || 0,
  }));

  res.status(200).json({
    success: true,
    count: enrichedCategories.length,
    categories: enrichedCategories,
  });
};

exports.getCategory = async (req, res, next) => {
  const category = await Category.findById(req.params.id).lean();

  if (!category || (!category.isActive && req.user?.role !== "Admin")) {
    return next(new AppError("Category not found", 404));
  }

  const productCount = await Product.countDocuments({
    category: category._id,
    isActive: true,
  });

  res.status(200).json({
    success: true,
    category: {
      ...category,
      productCount,
    },
  });
};

exports.createCategory = async (req, res, next) => {
  try {
    const validatedData = categorySchema.parse(req.body);
    const uploadedImage = await uploadImage(
      req.file,
      process.env.CLOUDINARY_CATEGORY_FOLDER ||
        "shree-mahakaal-automations/categories",
    );
    const image = uploadedImage || normalizeImageObject(req.body.image || req.body.imageUrl);

    const existingCategory = await Category.findOne({
      name: validatedData.name,
    });

    if (existingCategory) {
      return next(new AppError("Category already exists", 400));
    }

    const category = await Category.create({
      ...validatedData,
      ...(image && { image }),
    });

    return res.status(201).json({
      success: true,
      message: "Category created successfully",
      category,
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

exports.updateCategory = async (req, res, next) => {
  try {
    const validatedData = categorySchema.partial().parse(req.body);
    const category = await Category.findById(req.params.id);

    if (!category) {
      return next(new AppError("Category not found", 404));
    }

    Object.assign(category, validatedData);

    const uploadedImage = await uploadImage(
      req.file,
      process.env.CLOUDINARY_CATEGORY_FOLDER ||
        "shree-mahakaal-automations/categories",
    );

    if (uploadedImage || req.body.image !== undefined || req.body.imageUrl !== undefined) {
      category.image =
        uploadedImage ||
        normalizeImageObject(req.body.image || req.body.imageUrl) ||
        undefined;
    }

    await category.save();

    return res.status(200).json({
      success: true,
      message: "Category updated successfully",
      category,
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

exports.deleteCategory = async (req, res, next) => {
  const category = await Category.findById(req.params.id);

  if (!category) {
    return next(new AppError("Category not found", 404));
  }

  category.isActive = false;
  await category.save();

  res.status(200).json({
    success: true,
    message: "Category archived successfully",
  });
};
