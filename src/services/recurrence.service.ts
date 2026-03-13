import { Recurrence, Availability } from '../models';

export const createRecurrence = async (data: any) => {
    try {
        const recurrence = await Recurrence.create(data);
        console.log('Successfully created Recurrence');
        return recurrence;
    } catch (error: any) {
        console.log('Error in createRecurrence:', error.message);
        throw new Error(error.message);
    }
};

export const updateRecurrenceById = async (id: string, updateData: any) => {
    try {
        const recurrence = await Recurrence.findById(id);
        if (!recurrence) {
            throw new Error('Recurrence not found');
        }
        Object.assign(recurrence, updateData); 
        await recurrence.save();
        return recurrence;
    } catch (error: any) {
        throw new Error(error.message);
    }
};

export const getRecurrenceById = async (id: string) => {
    try {
        const recurrence = await Recurrence.findById(id).lean();
        if (!recurrence) {
            throw new Error('Recurrence not found');
        }
        return recurrence;
    } catch (error: any) {
        throw new Error(error.message);
    }
};

export const getAllRecurrences = async () => {
    try {
        const recurrences = await Recurrence.find({ status: true }).lean();
        return recurrences;
    } catch (error: any) {
        throw new Error(error.message);
    }
};

export const deleteRecurrenceById = async (id: string) => {
    try {
        const recurrence = await Recurrence.findById(id);
        if (!recurrence) {
            throw new Error('Recurrence not found');
        }

        recurrence.status = false;
        await recurrence.save();

        await Availability.updateMany(
            { recurrenceRuleIds: id },
            { status: false }
        );

        return recurrence;
    } catch (error: any) {
        throw new Error(error.message);
    }
};

export const deleteRecurrenceByProductId = async (productId: string) => {
    try {
        const result = await Recurrence.deleteMany({ productId });
        return result.deletedCount;
    } catch (error) {
        console.error('Error in recurrenceService:', error);
        throw error;
    }
};

export const getRecurrenceByProductId = async (productId: string) => {
    try {
        const recurrences = await Recurrence.find({ productId, status: true }).lean();
        if (!recurrences || recurrences.length === 0) {
            throw new Error('RecurrenceProduct not found');
        }
        return recurrences;
    } catch (error: any) {
        throw new Error(error.message);
    }
};
