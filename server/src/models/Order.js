import mongoose from "mongoose";
const orderSchema = new mongoose.Schema(
  {
    orderNumber: { type: String, unique: true },
    customer: {
      name: { type: String, required: true },
      phone: { type: String, required: true },
      email: { type: String, required: true },
      address: { type: String, required: true },
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      default: null,
    },
    productTitle: { type: String, required: true },
    productImage: { type: String, default: "" },
    quotedPrice: { type: Number, default: 0 },
    customization: { type: String, default: "" },
    referenceImage: { type: String, default: "" },
    referencePublicId: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Pending", "In Progress", "Completed", "Delivered"],
      default: "Pending",
    },
    amountReceived: { type: Number, default: 0, min: 0 },
    notes: { type: String, default: "" },
  },
  { timestamps: true },
);
orderSchema.pre("validate", function (next) {
  if (!this.orderNumber)
    this.orderNumber = "VC-" + Date.now().toString().slice(-8);
  next();
});
export default mongoose.model("Order", orderSchema);
