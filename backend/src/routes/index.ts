import { Router } from 'express';
import healthRoutes from './health.routes.js';
import customerRoutes from './customer.routes.js';
import categoryRoutes from './category.routes.js';
import measurementRoutes from './measurement.routes.js';
import orderRoutes from './order.routes.js';
import workerRoutes from './worker.routes.js';
import assignmentRoutes from './assignment.routes.js';
import paymentRoutes from './payment.routes.js';
import settingsRoutes from './settings.routes.js';
import receiptRoutes from './receipt.routes.js';
import backupRoutes from './backup.routes.js';
import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import dashboardRoutes from './dashboard.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/users', userRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/customers', customerRoutes);
router.use('/categories', categoryRoutes);
router.use('/measurements', measurementRoutes);
router.use('/orders', orderRoutes);
router.use('/workers', workerRoutes);
router.use('/assignments', assignmentRoutes);
router.use('/payments', paymentRoutes);
router.use('/settings', settingsRoutes);
router.use('/backup', backupRoutes);
router.use('/', receiptRoutes);

export default router;
