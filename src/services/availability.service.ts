import { Availability } from "../models";
import * as recurrenceService from "./recurrence.service";
import * as productService from "./product.service";
import { parse, addHours, format } from 'date-fns';
import moment from 'moment';

const getWeekdayIndex = (weekdayName: string) => {
    const date = new Date();
    const weekdays = [];
    for (let i = 0; i < 7; i++) {
        date.setDate(date.getDate() - date.getDay() + i);
        const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long' }).format(date).slice(0, 2);
        weekdays.push(weekday);
    }
    return weekdays.indexOf(weekdayName);
};

export const formatTime = (time: string) => time.slice(0, 5);

export const calculateEndTime = (startTime: string, duration: string) => {
    const parsedStartTime = parse(startTime, 'HH:mm', new Date());
    const endTime = addHours(parsedStartTime, parseInt(duration, 10));
    return format(endTime, 'HH:mm');
};

export const createAvailabilityForTimeSlot = async (timeSlot: any, date: Date, recurrenceId: string, productId: string, data: any) => {
    const { startTime, duration } = timeSlot;
    const { color, minTotalPax, maxCapacity, maxCapacityForPickup } = data;
    const endTime = calculateEndTime(startTime, duration);
    const dateString = date instanceof Date ? date.toISOString() : null;
    if (!dateString) return {};
    const datePart = dateString.split('T')[0];
    const formattedStartTime = formatTime(startTime);
    const formattedEndTime = formatTime(endTime);
    const startDateAndTimeD = moment(datePart).set({
        hour: parseInt(formattedStartTime.split(':')[0], 10),
        minute: parseInt(formattedStartTime.split(':')[1], 10),
        second: 0,
        millisecond: 0
    }).toISOString();
    const endDateAndTimeD = moment(datePart).set({
        hour: parseInt(formattedEndTime.split(':')[0], 10),
        minute: parseInt(formattedEndTime.split(':')[1], 10),
        second: 0,
        millisecond: 0
    }).toISOString();
    
    const availability = await createAvailability({
        startTime: formattedStartTime,
        time: { startTime: formattedStartTime, endTime: formattedEndTime },
        date: date.toISOString(),
        recurrenceRuleIds: recurrenceId,
        productId,
        dateAndTime: { startDateAndTime: startDateAndTimeD, endDateAndTime: endDateAndTimeD },
        color,
        minTotalPax,
        maxCapacity,
        maxCapacityForPickup,
    });

    return (availability as any).toObject();
};

export const createAvailabilityForRecurrence = async (data: any, times: any[], recurrenceId: string) => {
    let availabilities: any[] = [];
    if (['FIXED_DATE', 'DATE_RANGE'].includes(data.type)) {
        const { productId, bom, appliesToAllStartTimes, affectedStartTimes } = data;
        const { dtStart, until, byWeekday } = bom;
        const startDate = new Date(dtStart);
        const endDate = new Date(until);
        const availabilityPromises: any[] = [];

        if (data.type === 'DATE_RANGE') {
            const daysToCreate = [];
            if (!Array.isArray(byWeekday)) {
                for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
                    daysToCreate.push(new Date(d));
                }
            } else {
                const targetWeekdays = byWeekday.map(day => getWeekdayIndex(day));
                for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
                    if (targetWeekdays.includes(d.getDay())) daysToCreate.push(new Date(d));
                }
            }

            for (const date of daysToCreate) {
                if (appliesToAllStartTimes) {
                    times.forEach(timeSlot => availabilityPromises.push(createAvailabilityForTimeSlot(timeSlot, date, recurrenceId, productId, data)));
                } else {
                    affectedStartTimes.forEach((startTimeId: any) => {
                        const slot = times.find(t => t.id === startTimeId);
                        if (slot) availabilityPromises.push(createAvailabilityForTimeSlot(slot, date, recurrenceId, productId, data));
                    });
                }
            }
        } else if (data.type === 'FIXED_DATE') {
            if (appliesToAllStartTimes) {
                times.forEach(timeSlot => availabilityPromises.push(createAvailabilityForTimeSlot(timeSlot, startDate, recurrenceId, productId, data)));
            } else {
                affectedStartTimes.forEach((startTimeId: any) => {
                    const slot = times.find(t => t.id === startTimeId);
                    if (slot) availabilityPromises.push(createAvailabilityForTimeSlot(slot, startDate, recurrenceId, productId, data));
                });
            }
        }
        availabilities = await Promise.all(availabilityPromises);
    }

    else if (data.type === 'MONTHLY') {
        const { productId, bom, appliesToAllStartTimes, affectedStartTimes } = data;
        const { byMonth, byWeekday } = bom;
        const currentYear = new Date().getFullYear();
        const yearsToProcess = [currentYear, currentYear + 1];
        const monthsToProcess = byMonth.map(({ value }: any) => new Date(`${value} 1, ${currentYear}`).getMonth());
        const targetWeekdays = byWeekday.map((day: any) => getWeekdayIndex(day));
        const availabilityPromises: any[] = [];

        yearsToProcess.forEach(year => {
            monthsToProcess.forEach((monthIndex: number) => {
                const firstDay = new Date(year, monthIndex, 1);
                const lastDay = new Date(year, monthIndex + 1, 0);
                for (let d = new Date(firstDay); d <= lastDay; d.setDate(d.getDate() + 1)) {
                    if (targetWeekdays.includes(d.getDay())) {
                        if (appliesToAllStartTimes) {
                            times.forEach(timeSlot => availabilityPromises.push(createAvailabilityForTimeSlot(timeSlot, d, recurrenceId, productId, data)));
                        } else {
                            affectedStartTimes.forEach((startTimeId: any) => {
                                const slot = times.find(t => t.id === startTimeId);
                                if (slot) availabilityPromises.push(createAvailabilityForTimeSlot(slot, d, recurrenceId, productId, data));
                            });
                        }
                    }
                }
            });
        });

        availabilities = await Promise.all(availabilityPromises);
    }

    else if (data.type === 'WEEKLY') {
        const { productId, bom, appliesToAllStartTimes, affectedStartTimes } = data;
        const { dtStart, until, byWeekday } = bom;
        const targetWeekdays = byWeekday.map((day: any) => getWeekdayIndex(day));
        let startDate = new Date();
        let endDate = until ? new Date(until) : new Date(new Date().setFullYear(new Date().getFullYear() + 1));
        endDate.setHours(23, 59, 59, 999);
        if (isNaN(startDate.getTime())) startDate = new Date();
        if (isNaN(endDate.getTime())) endDate = new Date(new Date().setFullYear(new Date().getFullYear() + 1));
        const availabilityPromises: any[] = [];
        for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
            if (targetWeekdays.includes(d.getDay())) {
                if (appliesToAllStartTimes) {
                    times.forEach(timeSlot => availabilityPromises.push(createAvailabilityForTimeSlot(timeSlot, d, recurrenceId, productId, data)));
                } else {
                    affectedStartTimes.forEach((startTimeId: any) => {
                        const slot = times.find(t => t.id === startTimeId);
                        if (slot) availabilityPromises.push(createAvailabilityForTimeSlot(slot, d, recurrenceId, productId, data));
                    });
                }
            }
        }
        availabilities = await Promise.all(availabilityPromises);
    }
    return availabilities.filter(item => Object.keys(item).length > 0);
};

export const createAvailability = async (availabilityData: any) => {
  try {
    const newAvailability = await Availability.create(availabilityData);
    return newAvailability;
  } catch (error: any) {
    throw new Error(`Error creating availability: ${error.message}`);
  }
};

export const updateAvailability = async (id: string, availabilityData: any) => {
  try {
    const availability = await Availability.findById(id);
    if (!availability) return null;
    Object.assign(availability, availabilityData);
    await availability.save();
    return availability;
  } catch (error: any) {
    throw new Error(`Error updating availability: ${error.message}`);
  }
};

export const getAvailabilityById = async (id: string) => {
  try {
    const availability = await Availability.findById(id)
      .populate("recurrenceRuleIds") 
      .lean();
    if (!availability) throw new Error("Availability not found");
    return availability;
  } catch (error: any) {
    throw new Error(error.message);
  }
};

export const getAllAvailability = async (startDate?: string, endDate?: string) => {
  try {
    const filter: any = { status: true };

    if (startDate && endDate) {
      filter.date = {
        $gte: startDate,
        $lte: endDate,
      };
    }
    const availabilities = await Availability.find(filter)
      .populate("recurrenceRuleIds")
      .lean();
    const parsedAvailabilities = availabilities.map((availability: any) => {
      ["time", "date", "dateAndTime", "startTime"].forEach((field) => {
        if (availability[field]) {
          availability[field] = availability[field];
        }
      });
      return availability;
    });

    return parsedAvailabilities;
  } catch (error: any) {
    throw new Error(error.message);
  }
};

export const deleteAvailabilityById = async (id: string) => {
  try {
    const availability = await Availability.findById(id);
    if (!availability) throw new Error("Availability not found");

    availability.status = false;
    await availability.save();
    return true;
  } catch (error: any) {
    throw new Error(error.message);
  }
};

export const deleteAvailability = async (productId: string | string[], recurrenceRuleIds?: string | string[]) => {
  try {
    const filter: any = {};

    let actualProductId = Array.isArray(productId) ? productId[0] : productId;

    if (Array.isArray(recurrenceRuleIds) && recurrenceRuleIds.length > 0) {
      filter.recurrenceRuleIds = { $in: recurrenceRuleIds };
    } else if (actualProductId) {
      filter.productId = actualProductId;
    } else {
      throw new Error("Either recurrenceRuleIds or productId must be provided");
    }

    const result = await Availability.updateMany(filter, { status: false });
    console.log(`${result.modifiedCount} availability entries updated successfully`);
  } catch (error: any) {
    console.error("Error deleting availability:", error);
    throw new Error(`Error deleting availability: ${error.message}`);
  }
};

export const deleteAvailabilityProductId = async (recurrenceRuleIds: string | string[]) => {
  try {
    const result = await Availability.deleteMany({ recurrenceRuleIds });
    return { message: "availability deleted successfully", deletedCount: result.deletedCount };
  } catch (error: any) {
    throw new Error(`Error deleting availability by product ID: ${error.message}`);
  }
};

export const getAvailabilityByProductId = async (productId: string, startDate?: string, endDate?: string) => {
  try {
    const recurrenceForProductIds = await recurrenceService.getRecurrenceByProductId(productId);
    console.log(recurrenceForProductIds,"PPPPPPPPPPPPPPPPPPPPPPPPP")
    const product = await productService.getProductById(productId);

    if (!product) throw new Error("Product not found");

    const times = product.times;

    // generate availability for each recurrence
    const availabilities = await Promise.all(
      recurrenceForProductIds.map(async (recurrence: any) => {
        const recurrenceId = recurrence._id || recurrence.id;
        const data = recurrence;
        return await createAvailabilityForRecurrence(data, times, recurrenceId);
      })
    );

    // flatten and filter by startDate/endDate
    const filteredAvailabilities = (availabilities as any[]).flat().filter((availability: any) => {
      const availabilityDate = new Date(availability.date);
      if (startDate && endDate) {
        const endOfDay = new Date(endDate);
        endOfDay.setHours(23, 59, 59, 999);
        return availabilityDate >= new Date(startDate) && availabilityDate <= endOfDay;
      } else if (startDate) {
        return availabilityDate >= new Date(startDate);
      } else if (endDate) {
        const endOfDay = new Date(endDate);
        endOfDay.setHours(23, 59, 59, 999);
        return availabilityDate <= endOfDay;
      }
      return true;
    });

    console.log("filteredAvailabilities-------------------------------------------",filteredAvailabilities)

    if (!filteredAvailabilities.length)
      throw new Error("No availability found for the given product within the specified date range");

    return filteredAvailabilities;
  } catch (error: any) {
    throw new Error(error.message);
  }
};
