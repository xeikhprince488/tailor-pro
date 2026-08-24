import { Router } from 'express';
import {
  getMeasurements,
  getMeasurementsByCategory,
  getMeasurementById,
  createMeasurement,
  updateMeasurement,
  deleteMeasurement,
} from '../controllers/measurement.controller.js';
import { validate } from '../middleware/validate.js';
import { createMeasurementSchema, updateMeasurementSchema } from '../validators/measurement.validator.js';

const router = Router();

router.get('/', getMeasurements);
router.get('/category/:id', getMeasurementsByCategory);
router.get('/:id', getMeasurementById);
router.post('/', validate(createMeasurementSchema), createMeasurement);
router.put('/:id', validate(updateMeasurementSchema), updateMeasurement);
router.delete('/:id', deleteMeasurement);

export default router;
