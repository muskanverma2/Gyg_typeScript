import mongoose from "mongoose";

let cachedConnection: any = null;
const connectDB = async () => {
  if (cachedConnection && mongoose.connection.readyState === 1) {
    return cachedConnection;
  }
  try {
    const connection = await mongoose.connect(process.env.MONGO_URI as string, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    });
    cachedConnection = connection;
    console.log("✅ MongoDB Connected");
    return connection;
  } catch (error: any) {
    console.error("❌ MongoDB Connection Error:", error.message);
    if (process.env.NODE_ENV === 'production') {
      throw error;
    }
    process.exit(1);
  }
};
export default connectDB;
