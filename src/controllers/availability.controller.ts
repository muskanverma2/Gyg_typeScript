import { Request, Response } from "express";
import { recurrenceService, availabilityService } from "../services";

export const createAvailability = async (req: Request, res: Response) => {
  try {
    const availabilityData = req.body;
    const result = await availabilityService.createAvailability(availabilityData);
    return res.status(201).json(result);
  } catch (error: any) {
    return res
      .status(500)
      .json({ message: "Error creating availability", error: error.message });
  }
};

export const updateAvailability = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const availabilityData = req.body;
    const updatedAvailability = await availabilityService.updateAvailability(
      id as string,
      availabilityData
    );
    if (!updatedAvailability) {
      return res.status(404).json({ message: "Availability not found" });
    }
    return res.status(200).json(updatedAvailability);
  } catch (error: any) {
    return res
      .status(500)
      .json({ message: "Error updating availability", error: error.message });
  }
};

export const getAvailabilityBy = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const availability = await availabilityService.getAvailabilityById(id as string);
    return res.status(200).json({
      success: true,
      data: availability,
    });
  } catch (error: any) {
    return res.status(404).json({
      success: false,
      message: error.message,
    });
  }
};

export const getAllAvailability = async (req: Request, res: Response) => {
  try {
    const { startDate, endDate } = req.query;
    const availabilities = await availabilityService.getAllAvailability(
      startDate as string,
      endDate as string
    );
    return res.status(200).json({
      success: true,
      data: availabilities,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

export const deleteAvailability = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await availabilityService.deleteAvailabilityById(id as string);
    return res.status(200).json({
      success: true,
      message: "Availability deleted successfully",
    });
  } catch (error: any) {
    return res.status(404).json({
      success: false,
      message: error.message,
    });
  }
};

export const deleteAvailabilityProductId = async (req: Request, res: Response) => {
  try {
    const { recurrenceRuleIds } = req.params;
    if (!recurrenceRuleIds) {
      return res.status(400).json({
        success: false,
        message: "Product ID is required",
      });
    }
    await availabilityService.deleteAvailabilityProductId(recurrenceRuleIds);
    return res.status(200).json({
      success: true,
      message: "Availability deleted successfully",
    });
  } catch (error: any) {
    return res.status(404).json({
      success: false,
      message: error.message,
    });
  }
};

export const getAvailabilityByProductId = async (req: Request, res: Response) => {
  try {
    const { productId } = req.params;
    const { startDate, endDate } = req.query;
    const recurrence = await availabilityService.getAvailabilityByProductId(
      productId as string,
      startDate as string,
      endDate as string
    );
    return res.status(200).json({
      success: true,
      message: "RecurrenceProductByProductId fetched successfully",
      data: recurrence,
    });
  } catch (error: any) {
    return res.status(404).json({
      success: false,
      message: error.message,
    });
  }
};
