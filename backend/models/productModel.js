const mongoose = require("mongoose");

const Product = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  category: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Category",
    required: true,
  },
  brand: { type: String, required: true, trim: true },
  model: { type: String, trim: true },
  stock: { type: Number, required: true, min: 0, default: 0 },
  images: [
    {
      public_id: String,
      url: String,
    },
  ],
  features: [String],
  compatibility: [String],
  specifications: mongoose.Schema.Types.Mixed,
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

Product.pre("save", function updateTimestamp() {
  this.updatedAt = Date.now();
});

module.exports = mongoose.model("Product", Product);
