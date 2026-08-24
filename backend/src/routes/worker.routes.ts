import { Router } from 'express';
import {
  getWorkers,
  getWorkerById,
  createWorker,
  updateWorker,
  deleteWorker,
} from '../controllers/worker.controller.js';
import { validate } from '../middleware/validate.js';
import { createWorkerSchema, updateWorkerSchema } from '../validators/worker.validator.js';

const router = Router();

router.get('/', getWorkers);
router.get('/:id', getWorkerById);
router.post('/', validate(createWorkerSchema), createWorker);
router.put('/:id', validate(updateWorkerSchema), updateWorker);
router.delete('/:id', deleteWorker);

export default router;
