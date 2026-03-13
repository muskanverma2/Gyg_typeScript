import Product from "../models/product";
import mongoose from "mongoose";

export const createProduct = async (productData: any) => {
  try {
    if (productData) {
      const existingCode = await Product.findOne({
        status: true,
        code: productData.code,
      });

      if (existingCode) {
        throw new Error("Code already exists");
      }
    }
    const result = await Product.create(productData);
    return result;
  } catch (error: any) {
    console.error("Error creating product:", error);
    throw error;
  }
};

export const updateProduct = async (id: string, updateData: any) => {
  try {
    const product = await Product.findById(id);
    if (!product) {
      throw new Error("Product not found");
    }
    Object.assign(product, updateData);
    await product.save();
    return product;
  } catch (error: any) {
    throw new Error(error.message);
  }
};

export const getProductById = async (id: string) => {
  try {
    let organizedData;
    if (mongoose.Types.ObjectId.isValid(id)) {
      organizedData = await Product.findById(id);
    } else {
      organizedData = await Product.findOne({ mysqlProductId: id });
    }
    if (!organizedData) {
      return null;
    }
    return organizedData.toObject();
  } catch (error) {
    console.error("Error fetching product by ID:", error);
    throw error;
  }
};

export const getCreatedDateFilter = (createdAtFilter: string, startDate: string | null = null, endDate: string | null = null) => {
  const now = new Date();
  const start = new Date();
  const end = new Date();

  switch (createdAtFilter) {
    case "All_Dates":
      return null;

    case "today":
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      return { $gte: start, $lte: end };

    case "yesterday":
      start.setDate(now.getDate() - 1);
      start.setHours(0, 0, 0, 0);
      end.setDate(now.getDate() - 1);
      end.setHours(23, 59, 59, 999);
      return { $gte: start, $lte: end };

    case "thisWeek": {
      const day = now.getDay();
      const diff = now.getDate() - day + (day === 0 ? -6 : 1);
      start.setDate(diff);
      start.setHours(0, 0, 0, 0);
      end.setDate(diff + 6);
      end.setHours(23, 59, 59, 999);
      return { $gte: start, $lte: end };
    }

    case "lastWeek": {
      const day = now.getDay();
      const diff = now.getDate() - day - 6;
      start.setDate(diff);
      start.setHours(0, 0, 0, 0);
      end.setDate(diff + 6);
      end.setHours(23, 59, 59, 999);
      return { $gte: start, $lte: end };
    }

    case "thisMonth":
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      end.setMonth(now.getMonth() + 1, 0);
      end.setHours(23, 59, 59, 999);
      return { $gte: start, $lte: end };

    case "lastMonth":
      start.setMonth(now.getMonth() - 1, 1);
      start.setHours(0, 0, 0, 0);
      end.setMonth(now.getMonth(), 0);
      end.setHours(23, 59, 59, 999);
      return { $gte: start, $lte: end };

    case "thisYear":
      start.setMonth(0, 1);
      start.setHours(0, 0, 0, 0);
      end.setMonth(11, 31);
      end.setHours(23, 59, 59, 999);
      return { $gte: start, $lte: end };

    case "customRange":
      if (startDate && endDate) {
        return {
          $gte: new Date(startDate + " 00:00:00"),
          $lte: new Date(endDate + " 23:59:59"),
        };
      }

      if (startDate && !endDate) {
        return {
          $gte: new Date(startDate + " 00:00:00"),
        };
      }

      if (!startDate && endDate) {
        return {
          $lte: new Date(endDate + " 23:59:59"),
        };
      }
      return null;
    default:
      return null;
  }
};

export const getAllProducts = async (
  page: number,
  limit: number,
  sortBy: string,
  sortOrder: string,
  falsePagination: boolean
) => {
  try {
    const offset = (page - 1) * limit;
    const validSortFields = ["code", "title", "createdAt", "updatedAt"];
    const orderField = validSortFields.includes(sortBy) ? sortBy : "createdAt";
    const orderDirection = sortOrder && sortOrder.toUpperCase() === "ASC" ? 1 : -1;
    if (falsePagination) {
      const products = await Product.find().sort({ [orderField]: orderDirection });

      const parsedProducts = products.map((product: any) => {
        const productData = product.toObject();
        return {
          ...productData,
          specialOffers: productData.specialOffers || [],
        };
      });

      return {
        total: parsedProducts.length,
        totalPages: 1,
        currentPage: 1,
        products: parsedProducts,
      };
    }
    const [products, total] = await Promise.all([
      Product.find()
        .sort({ [orderField]: orderDirection })
        .skip(offset)
        .limit(limit),
      Product.countDocuments(),
    ]);
    const parsedProducts = products.map((product: any) => {
      const productData = product.toObject();
      return {
        ...productData,
        images: productData.images,
        themes: productData.themes,
        bookingCutOffTime: productData.bookingCutOffTime,
        times: productData.times,
        pickupPlaces: productData.pickupPlaces,
        dropoffPlaces: productData.dropoffPlaces,
        locations: productData.locations,
        cancellationPolicies: productData.cancellationPolicies,
        whatToBring: productData.whatToBring,
        ageRanges: productData.ageRanges,
        exclusions: productData.exclusions,
        inclusions: productData.inclusions,
        categories: productData.categories,
        destinations: productData.destinations,
        languages: productData.languages,
        languagesTour: productData.languagesTour,
        resources: productData.resources,
        rates: productData.rates,
        tasks: productData.tasks,
        experienceType: productData.experienceType,
        specialOffers: productData.specialOffers || [],
      };
    });
    return {
      total: total,
      totalPages: Math.ceil(total / limit),
      currentPage: page,
      products: parsedProducts,
    };
  } catch (error) {
    console.error("Error fetching products:", error);
    throw error;
  }
};

export const getAllProductWithSi = async (page: number, limit: number) => {
  try {
    const offset = (page - 1) * limit;
    const [products, total] = await Promise.all([
      Product.find({
        status: true,
        supplierId: { $ne: null },
      })
        .sort({ createdAt: -1 })
        .skip(offset)
        .limit(limit),
      Product.countDocuments({
        status: true,
        supplierId: { $ne: null },
      }),
    ]);
    return {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      data: products,
    };
  } catch (error: any) {
    throw new Error(`Unable to fetch products: ${error.message}`);
  }
};

export const deleteProduct = async (id: string) => {
  try {
    const product = await Product.findById(id);

    if (!product) {
      return null;
    }
    product.status = false;
    await product.save();
    return product;
  } catch (error) {
    console.error("Error deleting product:", error);
    throw error;
  }
};

export const updateProductBySyncId = async (syncId: string, updateData: any, session: any = null) => {
  try {
    const options: any = {
      new: true,
      lean: true,
    };
    if (session) {
      options.session = session;
    }
    const product = await Product.findOneAndUpdate(
      { syncId },
      { $set: updateData },
      options
    );

    if (!product) {
      throw new Error("Product not found");
    }
    return product;
  } catch (error) {
    console.error("Mongo service updateProductBySyncId error:", error);
    throw error;
  }
};

export const getProductBySyncId = async (syncId: string) => {
  try {
    const product = await Product.findOne({ syncId }).lean();
    if (!product) {
      throw new Error("Product not found in Mongo");
    }
    return product;
  } catch (error: any) {
    console.error("Mongo service getProductBySyncId error:", error);
    throw new Error("Failed to fetch product by syncId: " + error.message);
  }
};

export const deleteProductBySyncId = async (syncId: string) => {
  const deletedProduct: any = await Product.findOneAndDelete({ syncId });
  if (!deletedProduct) {
    throw new Error("Product not found");
  }
  return deletedProduct.toObject();
};

export const hardReplaceMongoProduct = async (productData: any) => {
  try {
    if (!productData || !productData.syncId) {
      throw new Error("Product data with syncId is required");
    }

    const mongoProduct = await Product.findOneAndReplace(
      { syncId: productData.syncId },
      productData,
      { upsert: true, new: true, overwrite: true }
    );

    return mongoProduct;
  } catch (error: any) {
    console.error("Mongo Hard Replace Error:", error.message);
    throw new Error("Failed to sync product to Mongo: " + error.message);
  }
};
