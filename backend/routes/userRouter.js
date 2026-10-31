const userRouter = require("express").Router();
const {
  addFavourite,
  addToCart,
  clearCart,
  getCart,
  getFavourites,
  removeCartItem,
  removeFavourite,
  updateAddress,
  updateCartItem,
  updateProfile,
} = require("../controllers/userController");
const { isAuthenticated } = require("../middlewares/auth");

userRouter.use(isAuthenticated);

userRouter.put("/me", updateProfile);
userRouter.put("/me/address", updateAddress);

userRouter.get("/cart", getCart);
userRouter.post("/cart", addToCart);
userRouter.patch("/cart/:productId", updateCartItem);
userRouter.delete("/cart/:productId", removeCartItem);
userRouter.delete("/cart", clearCart);

userRouter.get("/favourites", getFavourites);
userRouter.post("/favourites/:productId", addFavourite);
userRouter.delete("/favourites/:productId", removeFavourite);

module.exports = userRouter;
