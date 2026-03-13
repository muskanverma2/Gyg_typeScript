import { Request, Response } from 'express';
import { gygAvailabilityService } from '../services';

export const getAvailability = async (req: Request, res: Response) => {
  try {
    const response = await gygAvailabilityService.getAvailability(
      req.query
    );
    return res.status(200).json(response);
  } catch (error: any) {
    console.error('Get Availability Error:', error);
    return res.status(error.statusCode || 500).json({
      error: error.message || 'Internal Server Error'
    });
  }
};


export const create = async (req: Request, res: Response) => {
  try {
    const requestData = req.body?.data || req.body;
    const reservation = await gygAvailabilityService.createReservation(requestData);
    return res.status(200).json({ data: reservation });
  } catch (error: any) {
    console.error('Create Reservation Error:', error);
    return res.status(error.statusCode || 500).json({
      errorCode: error.errorCode || 'INTERNAL_SYSTEM_FAILURE',
      errorMessage: error.errorMessage || 'Internal server error',
      ...(error.ticketCategory && { ticketCategory: error.ticketCategory }),
      ...(error.participantsConfiguration && { participantsConfiguration: error.participantsConfiguration })
    });
  }
};

export const cancelReservation = async (req: Request, res: Response) => {
  try {
    const data = req.body;
    const reservation = await gygAvailabilityService.cancelReservation(data);
    return res.status(200).json({
      data: { reservationReference: (reservation as any).data.reservationReference }
    });
  } catch (error: any) {
    console.error('Cancel Reservation Error:', error);
    return res.status(error.statusCode || 500).json({
      error: error.message || 'Internal Server Error'
    });
  }
};

export const createBooking = async (req: Request, res: Response) => {
  try {
    const bookingData = req.body;
    const newBooking = await gygAvailabilityService.createBooking(bookingData);
    return res.status(200).json(newBooking);
  } catch (error: any) {
    console.error('Create Booking Error:', error);
    return res.status(500).json({
      errorCode: 'INTERNAL_SYSTEM_FAILURE',
      errorMessage: 'Received invalid booking response from external system'
    });
  }
};


export const cancelBooking = async (req: Request, res: Response) => {
  try {
    const response = await gygAvailabilityService.cancelBooking(req.body);
    console.log('Controller: cancelBooking response:', JSON.stringify(response, null, 2));
    return res.status(200).json(response);
  } catch (error: any) {
    console.error('Cancel Booking Error:', error);
    return res.status(500).json({
      errorCode: 'INTERNAL_SYSTEM_FAILURE',
      errorMessage: 'Failed to cancel booking'
    });
  }
};


export const getAllGygBookings = async (req: Request, res: Response) => {
  try {
    const bookings = await gygAvailabilityService.getAllGygBookings();
    return res.status(200).json({ success: true, data: bookings });
  } catch (error: any) {
    console.error('Get All Bookings Error:', error);
    return res.status(500).json({ success: false, message: error.message });
  }
};
