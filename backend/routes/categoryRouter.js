const categoryRouter = require("express").Router();
const {
  createCategory,
  deleteCategory,
  getCategories,
  getCategory,
  updateCategory,
} = require("../controllers/categoryController");
const {
  attachUserIfAuthenticated,
  isAuthenticated,
  isAuthorised,
} = require("../middlewares/auth");
const { categoryImageUpload } = require("../middlewares/upload");

categoryRouter.use(attachUserIfAuthenticated);

categoryRouter.get("/", getCategories);
categoryRouter.get("/:id", getCategory);
categoryRouter.post(
  "/",
  isAuthenticated,
  isAuthorised("Admin"),
  categoryImageUpload,
  createCategory,
);
categoryRouter.put(
  "/:id",
  isAuthenticated,
  isAuthorised("Admin"),
  categoryImageUpload,
  updateCategory,
);
categoryRouter.delete(
  "/:id",
  isAuthenticated,
  isAuthorised("Admin"),
  deleteCategory,
);

module.exports = categoryRouter;
