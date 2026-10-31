const mongoose = require("mongoose");

const Review = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  rating: { type: Number, required: true, min: 1, max: 5 },
  comment: { type: String, trim: true },
  images: [
    {
      public_id: String,
      url: String,
    },
  ],
  isVerified: { type: Boolean, default: false }, // if user actually purchased
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now },
});

// Compound index to ensure one review per user per product
Review.index({ user: 1, product: 1 }, { unique: true });

Review.pre("save", function updateTimestamp() {
  this.updatedAt = Date.now();
});

module.exports = mongoose.model("Review", Review);
