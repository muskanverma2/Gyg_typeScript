import mongoose, { Schema } from "mongoose";

const gygReserveSchema = new Schema(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      default: null,
    },
    gygBookingReference: {
      type: String,
      default: null,
    },
    reservationReference: {
      type: String,
      default: null,
    },
    dateTime: {
      type: Date,
      default: null,
    },
    bookingItems: {
      type: Schema.Types.Mixed,
      default: null,
    },
    status: {
      type: Boolean,
      default: true,
    },
  },
  {
    collection: "gygReserve",
    timestamps: true,
  }
);

const GygReserve = mongoose.model("GygReserve", gygReserveSchema);
export default GygReserve;
