import { Request, Response } from 'express';
import { recurrenceService, availabilityService, productService } from '../services';
import axios from "axios";
import { v4 as uuidv4 } from "uuid";

const MYSQL_BASE_URL = "http://192.168.29.95:3000/kan/recurrence";

export const createRecurrence = async (req: Request, res: Response) => {
  try {
    const data = { ...req.body };
    if (!data.syncId) {
      data.syncId = uuidv4();
    }
    const product: any = await productService.getProductById(data.productId);
    if (!product) throw new Error("Product not found");
    data.productId = product._id;
    const times = product.times;
    const recurrence: any = await recurrenceService.createRecurrence(data);
    const recurrenceId = recurrence._id.toString();
    const syncId = recurrence.syncId || data.syncId;
    const availabilities = await availabilityService.createAvailabilityForRecurrence(
      data,
      times,
      recurrenceId
    );
    const syncSource = req.headers["x-sync-source"] || "mongo";
    const mysqlSyncEnabled = Boolean(MYSQL_BASE_URL);
    const shouldSyncToMysql =
      mysqlSyncEnabled && syncSource !== "mysql" && recurrenceId;
    if (shouldSyncToMysql) {
      try {
        await axios.post(
          MYSQL_BASE_URL,
          {
            ...data,
            syncId,
            mongoRecurrenceId: recurrenceId,
            availabilities,
          },
          { headers: { "x-sync-source": "mongo" } }
        );

        console.log("✅ Recurrence + Availability synced to MySQL successfully");

      } catch (mysqlErr: any) {
        console.error(
          "❌ MySQL sync error (recurrence create):",
          mysqlErr.response?.data || mysqlErr.message
        );
      }

    } else {
      if (!mysqlSyncEnabled) {
        console.log("Skipping Mongo → MySQL sync (MYSQL_BASE_URL not set)");
      } else if (syncSource === "mysql") {
        console.log("Skipping Mongo → MySQL sync (request came from MySQL)");
      } else {
        console.log("Skipping Mongo → MySQL sync (missing recurrenceId)");
      }
    }
    return res.status(201).json({
      success: true,
      message: "Recurrence and availability created successfully",
      data: { recurrence, availabilities },
    });
  } catch (error: any) {
    console.log(error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const updateRecurrence = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const updateData = req.body;
        const existingRecurrence: any = await recurrenceService.getRecurrenceById(id as string);
        if (!existingRecurrence) return res.status(404).json({ success: false, message: 'Recurrence not found' });
        let availabilityData = null;
        const shouldUpdateAvailability = ['productId', 'type', 'bom', 'affectedStartTimes', 'appliesToAllStartTimes']
            .some(key => updateData[key] !== undefined && updateData[key] !== existingRecurrence[key]);

        if (shouldUpdateAvailability) {
            const product: any = await productService.getProductById(updateData.productId);
            if (!product) throw new Error('Product not found');

            const times = product.times;
            availabilityData = await availabilityService.createAvailabilityForRecurrence(updateData, times, id as string);
        }
        const updatedRecurrence = await recurrenceService.updateRecurrenceById(id as string, updateData);
        return res.status(200).json({
            success: true,
            message: 'Recurrence updated successfully',
            data: { updatedRecurrence, availabilityData },
        });
    } catch (error: any) {
        return res.status(400).json({ success: false, message: error.message });
    }
};

export const getRecurrenceBy = async (req: Request, res: Response) => {
    try {
        const recurrence = await recurrenceService.getRecurrenceById(req.params.id as string);
        return res.status(200).json({ success: true, message: 'Recurrence fetched successfully', data: recurrence });
    } catch (error: any) {
        return res.status(404).json({ success: false, message: error.message });
    }
};

export const getAllRecurrence = async (req: Request, res: Response) => {
    try {
        const recurrences = await recurrenceService.getAllRecurrences();
        return res.status(200).json({ success: true, message: 'All recurrences fetched successfully', data: recurrences });
    } catch (error: any) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const deleteRecurrence = async (req: Request, res: Response) => {
    try {
        const result = await recurrenceService.deleteRecurrenceById(req.params.id as string);
        return res.status(200).json(result);
    } catch (error: any) {
        return res.status(500).json({ success: false, message: error.message });
    }
};

export const deleteRecurrenceByProductId = async (req: Request, res: Response) => {
    try {
        const result: any = await recurrenceService.deleteRecurrenceByProductId(req.params.productId as string);
        if (result) return res.status(200).json({ message: 'Recurrence data deleted successfully', deletedCount: result });
        return res.status(404).json({ message: 'No recurrence data found for the given product ID' });
    } catch (error: any) {
        return res.status(500).json({ message: 'An error occurred while deleting recurrence data', error: error.message });
    }
};

export const getRecurrenceByProductId = async (req: Request, res: Response) => {
    try {
        const recurrence = await recurrenceService.getRecurrenceByProductId(req.params.productId as string);
        return res.status(200).json({ success: true, message: 'RecurrenceProductByProductId fetched successfully', data: recurrence });
    } catch (error: any) {
        return res.status(404).json({ success: false, message: error.message });
    }
};

