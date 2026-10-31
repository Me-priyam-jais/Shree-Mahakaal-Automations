const mongoose = require("mongoose");
const { CATEGORY_OPTIONS } = require("../constants/categories");

const Category = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    enum: CATEGORY_OPTIONS,
  },
  description: String,
  image: {
    public_id: String,
    url: String,
  },
  isActive: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model("Category", Category);
