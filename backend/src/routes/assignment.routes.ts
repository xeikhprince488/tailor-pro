import { Router } from 'express';
import { getAssignments, getAssignmentById, assignWorker, reassignWorker, unassignWorker } from '../controllers/assignment.controller.js';
import { validate } from '../middleware/validate.js';
import { assignWorkerSchema, reassignWorkerSchema } from '../validators/assignment.validator.js';

const router = Router();

router.get('/', getAssignments);
router.get('/:id', getAssignmentById);
router.post('/', validate(assignWorkerSchema), assignWorker);
router.post('/reassign', validate(reassignWorkerSchema), reassignWorker);
router.delete('/order/:orderId', unassignWorker);

export default router;
