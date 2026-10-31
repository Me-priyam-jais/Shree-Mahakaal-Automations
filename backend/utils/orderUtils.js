const Product = require("../models/productModel");

const restockOrderItems = async (orderItems) => {
  for (const item of orderItems) {
    if (!item.productId) {
      continue;
    }

    const product = await Product.findById(item.productId);
    if (!product) {
      continue;
    }

    product.stock += item.quantity;
    await product.save();
  }
};

module.exports = { restockOrderItems };
