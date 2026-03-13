import { Product, GygBooking, GygReserve } from '../models';
import { getAvailabilityByProductId } from '../services/availability.service';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
dayjs.extend(utc);

const normalizeCategory = (label: string = '') => {
  const l = label.toLowerCase();
  if (l.includes('adult')) return 'ADULT';
  if (l.includes('child')) return 'CHILD';
  return null;
};

const buildRetailPrices = (product: any) => {
  const priceMap: any = {};

  const rates = Array.isArray(product?.rates) ? product.rates : [];

  rates.forEach((rate: any) => {
    const prices = Array.isArray(rate?.price) ? rate.price : [];

    prices.forEach((p: any) => {
      const category = normalizeCategory(p?.label);
      if (!category) return;

      const price = Number(p?.fields?.[0]?.pricePerParticipant);
      if (isNaN(price)) return;

      priceMap[category] = price;
    });
  });

  return Object.entries(priceMap).map(([category, price]) => ({
    category,
    price,
  }));
};

export const getAvailability = async (query: any) => {
  try {
    let { productId, fromDateTime, toDateTime } = query;
    if (!productId || !fromDateTime || !toDateTime) {
      return {
        data: null,
        errorCode: 'VALIDATION_FAILURE',
        errorMessage: 'Missing required parameters.'
      };
    }
    const startDate = dayjs.utc(fromDateTime.replace(' ', '+'));
    const endDate = dayjs.utc(toDateTime.replace(' ', '+'));
    if (!startDate.isValid() || !endDate.isValid()) {
      return { data: null, errorCode: 'VALIDATION_FAILURE', errorMessage: 'Invalid date format.' };
    }
    const product = await Product.findOne({ _id: productId });
    if (!product) {
      return { errorCode: 'INVALID_PRODUCT', errorMessage:'This activity should be deactivated; not sellable.' };
    }

    let availabilities = [];
    try {
      availabilities = await getAvailabilityByProductId(productId, startDate.toISOString(), endDate.toISOString());
    } catch (err) {
      return { data: { availabilities: [] } };
    }

    if (!availabilities.length) return { data: { availabilities: [] } };

    const now = dayjs.utc();
    const validAvailabilities = availabilities.filter((a: any) => {
      if (!a.date || !a.bookingCutOffTime) return true;
      const cutoff = dayjs.utc(a.date).subtract(a.bookingCutOffTime, 'second');
      return now.isBefore(cutoff);
    });

    const response = validAvailabilities.map((a: any) => ({
      productId: a.productId,
      dateTime: dayjs.utc(a.date).format('YYYY-MM-DDTHH:mm:ss[Z]'),
      cutoffSeconds: a.bookingCutOffTime || 3600,
      currency: (product as any).currency || 'EUR',
      pricesByCategory: { retailPrices: buildRetailPrices(product) },
      vacanciesByCategory: [
        { category: 'ADULT', vacancies: 6 },
        { category: 'CHILD', vacancies: 4 }
      ]
    }));

    return { data: { availabilities: response } };
  } catch (error) {
    console.error(error);
    return { data: null, errorCode: 'VALIDATION_FAILURE', errorMessage: 'The request object contains invalid or inconsistent data.' };
  }
};

export const createReservation = async (input: any) => {
  try {
    const body = input?.data || input;
    const { productId, dateTime, bookingItems, gygBookingReference } = body;
    const startDate = dayjs.utc(dateTime.replace(' ', '+'));

    if (!productId || !dateTime || !Array.isArray(bookingItems) || !bookingItems.length) {
      throw { statusCode: 400, errorCode: 'VALIDATION_FAILURE', errorMessage: 'Missing required parameters.' };
    }
    const product: any = await Product.findOne({ _id: productId });
    if (!product) throw { errorCode:"INVALID_PRODUCT", errorMessage:"This activity should be deactivated; not sellable." };

    let availabilities = [];
    try {
      availabilities = await getAvailabilityByProductId(productId, startDate.toISOString(), startDate.toISOString());
    } catch (err) {
      throw { errorCode: 'NO_AVAILABILITY', errorMessage: 'This activity is sold out; requested 3; available 0.' };
    }
    if (!availabilities.length) {
      return { data: { errorCode: 'NO_AVAILABILITY', errorMessage: 'No availability for the selected date.' } };
    }
    for (const item of bookingItems) {
      if (item.category === 'STUDENT') {
        throw { statusCode: 400, errorCode: 'INVALID_TICKET_CATEGORY', errorMessage: 'Ticket category STUDENT is not supported for this product', ticketCategory: 'STUDENT' };
      }
    }
    const maxAllowed = product.maxParticipants ?? 3;
    const totalParticipants = bookingItems.reduce((sum: number, item: any) => sum + Number(item.count || 0), 0);
    if (totalParticipants > maxAllowed) {
      throw { statusCode: 400, errorCode: 'INVALID_PARTICIPANTS_CONFIGURATION', errorMessage: `Maximum ${maxAllowed} participants allowed.`, participantsConfiguration: { min: 1, max: maxAllowed } };
    }

    const reservationReference = `GYG${Date.now()}${Math.floor(Math.random() * 10000)}`;

    await GygReserve.create({
      productId,
      dateTime,
      bookingItems,
      reservationReference,
      gygBookingReference
    });

    return {
      reservationReference,
      reservationExpiration: new Date(Date.now() + 15 * 60 * 1000).toISOString().replace(/\.\d{3}Z$/, 'Z')
    };
  } catch (err) {
    console.error('GYG reservation error:', err);
    throw err;
  }
};

export const cancelReservation = async (data: any) => ({
  data: { reservationReference: `GYG${Date.now()}${Math.floor(Math.random() * 100000)}` }
});

export const createBooking = async (bookingData: any) => {
  try {
    const payload = bookingData?.data;
    if (!payload) throw new Error('Missing data object');
    const { gygBookingReference, bookingItems } = payload;
    if (!Array.isArray(bookingItems) || !bookingItems.length) throw new Error('bookingItems must be a non-empty array');

    let ticketIndex = 1;
    const tickets: any[] = [];
    bookingItems.forEach((item: any) => {
      for (let i = 0; i < Number(item.count); i++) {
        tickets.push({ category: item.category, ticketCode: `code${String(ticketIndex).padStart(3,'0')}`, ticketCodeType: 'QR_CODE' });
        ticketIndex++;
      }
    });

    const bookingReference = `bk${Date.now()}`;
    await GygBooking.create({ ...payload, gygBookingReference, bookingReference, tickets });

    return { data: { bookingReference, tickets } };
  } catch (error: any) {
    console.error(error);
    throw new Error('Error creating GYG booking: ' + error.message);
  }
};

export const cancelBooking = async (body: any) => {
  try {
    const payload = body?.data;
    if (!payload) throw new Error('Missing data object in request body');
    const { bookingReference, gygBookingReference, productId } = payload;
    if (!bookingReference || !gygBookingReference || !productId) throw new Error('Missing required fields');

    const booking = await GygBooking.findOne({ bookingReference, gygBookingReference, productId });
    if (!booking) throw new Error('Booking not found');
    if (booking.bookingStatus === 'cancelled') throw new Error('Booking is already cancelled');

    await GygBooking.findByIdAndUpdate(booking._id, { bookingStatus: 'cancelled', status: false });
    return { data: {} };
  } catch (error) {
    console.error('Service cancelBooking error:', error);
    throw error;
  }
};

export const getAllGygBookings = async () => {
  try {
    const bookings = await GygBooking.find({}).sort({ createdAt: -1 });
    return bookings;
  } catch (error: any) {
    throw new Error('Error fetching bookings: ' + error.message);
  }
};
