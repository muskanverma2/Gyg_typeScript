import express from 'express';
import * as recurrenceController from '../../controllers/recurrence.controller';
const router = express.Router();
router.post('/', recurrenceController.createRecurrence);
router.put('/:id', recurrenceController.updateRecurrence);
router.get('/:id', recurrenceController.getRecurrenceBy);
router.get('',recurrenceController.getAllRecurrence);
router.delete('/:id', recurrenceController.deleteRecurrence);
router.delete('/product/:productId', recurrenceController.deleteRecurrenceByProductId);
router.get('/product/:productId',recurrenceController.getRecurrenceByProductId);

export default router;
