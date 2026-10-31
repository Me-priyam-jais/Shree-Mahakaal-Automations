const productRouter = require("express").Router();
const {
  createProduct,
  deleteProduct,
  deleteReview,
  getFeaturedProducts,
  getProduct,
  getProductReviews,
  getProducts,
  updateProduct,
  upsertReview,
} = require("../controllers/productController");
const {
  attachUserIfAuthenticated,
  isAuthenticated,
  isAuthorised,
} = require("../middlewares/auth");
const { productImageUpload } = require("../middlewares/upload");

productRouter.use(attachUserIfAuthenticated);

productRouter.get("/featured", getFeaturedProducts);
productRouter.get("/", getProducts);
productRouter.get("/:id", getProduct);
productRouter.get("/:id/reviews", getProductReviews);
productRouter.post("/:id/reviews", isAuthenticated, upsertReview);
productRouter.delete("/:id/reviews/:reviewId", isAuthenticated, deleteReview);

productRouter.post(
  "/",
  isAuthenticated,
  isAuthorised("Admin"),
  productImageUpload,
  createProduct,
);
productRouter.put(
  "/:id",
  isAuthenticated,
  isAuthorised("Admin"),
  productImageUpload,
  updateProduct,
);
productRouter.delete(
  "/:id",
  isAuthenticated,
  isAuthorised("Admin"),
  deleteProduct,
);

module.exports = productRouter;
