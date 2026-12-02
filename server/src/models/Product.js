import mongoose from "mongoose";
const productSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    category: { type: String, default: "Handmade art" },
    price: { type: Number, required: true, min: 0 },
    creator: { type: String, default: "Victoria Creation" },
    description: { type: String, default: "" },
    howItsMade: { type: String, default: "" },
    image: { type: String, required: true },
    publicId: { type: String, default: "" },
    featured: { type: Boolean, default: false },
  },
  { timestamps: true },
);
export default mongoose.model("Product", productSchema);
