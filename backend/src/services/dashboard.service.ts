import { prisma } from '../config/prisma.js';
import type { DashboardResponseData, CategoryOrderData } from '../types/dashboard.types.js';

const CATEGORY_COLORS = [
  '#0D3791', '#2563EB', '#38BDF8', '#818CF8', '#A855F7', '#EC4899', '#64748B'
];

export class DashboardService {
  async getDashboardData(): Promise<DashboardResponseData> {
    const now = new Date();

    // 1. Total Customers
    const totalCustomers = await prisma.customer.count({
      where: { deletedAt: null },
    });

    // 2. Orders Summary counts
    const pendingOrders = await prisma.order.count({
      where: { status: 'Pending', deletedAt: null },
    });

    const completedOrders = await prisma.order.count({
      where: { status: { in: ['Ready', 'Delivered'] }, deletedAt: null },
    });

    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

    const todaysOrders = await prisma.order.count({
      where: {
        createdAt: { gte: startOfToday, lte: endOfToday },
        deletedAt: null,
      },
    });

    // 3. Weekly Orders (Monday..Sunday of current week)
    const currentDayOfWeek = now.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
    const distanceToMonday = currentDayOfWeek === 0 ? 6 : currentDayOfWeek - 1;

    const mondayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - distanceToMonday, 0, 0, 0, 0);
    const sundayEnd = new Date(mondayStart.getFullYear(), mondayStart.getMonth(), mondayStart.getDate() + 6, 23, 59, 59, 999);

    const weekOrders = await prisma.order.findMany({
      where: {
        createdAt: { gte: mondayStart, lte: sundayEnd },
        deletedAt: null,
      },
      select: { createdAt: true },
    });

    const dayCounts: Record<string, number> = {
      Mon: 0, Tue: 0, Wed: 0, Thu: 0, Fri: 0, Sat: 0, Sun: 0,
    };
    const dayKeys = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (const ord of weekOrders) {
      const dayIdx = ord.createdAt.getDay();
      const key = dayKeys[dayIdx];
      if (dayCounts[key] !== undefined) {
        dayCounts[key]++;
      }
    }

    const weeklyOrders = [
      { day: 'Mon', orders: dayCounts.Mon },
      { day: 'Tue', orders: dayCounts.Tue },
      { day: 'Wed', orders: dayCounts.Wed },
      { day: 'Thu', orders: dayCounts.Thu },
      { day: 'Fri', orders: dayCounts.Fri },
      { day: 'Sat', orders: dayCounts.Sat },
      { day: 'Sun', orders: dayCounts.Sun },
    ];

    // 4. Monthly Revenue (Jan..Dec of current year)
    const yearStart = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0);
    const yearEnd = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999);

    const payments = await prisma.payment.findMany({
      where: {
        createdAt: { gte: yearStart, lte: yearEnd },
      },
      select: { amount: true, createdAt: true },
    });

    const monthTotals = new Array(12).fill(0);
    for (const p of payments) {
      const monthIdx = p.createdAt.getMonth();
      if (!isNaN(monthIdx) && monthIdx >= 0 && monthIdx < 12) {
        monthTotals[monthIdx] += Number(p.amount);
      }
    }

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlyRevenue = monthNames.map((month, i) => ({
      month,
      revenue: monthTotals[i],
    }));

    // 5. Orders by Category
    const categories = await prisma.category.findMany({
      where: { deletedAt: null },
      select: { id: true, name: true },
    });

    const categoryOrderGroups = await prisma.order.groupBy({
      by: ['categoryId'],
      where: { deletedAt: null },
      _count: { id: true },
    });

    const countByCatId = new Map<string, number>();
    let totalCatOrders = 0;
    for (const g of categoryOrderGroups) {
      countByCatId.set(g.categoryId, g._count.id);
      totalCatOrders += g._count.id;
    }

    let topCategoryName = 'N/A';
    let maxCatCount = 0;

    const ordersByCategory: CategoryOrderData[] = categories.map((cat, idx) => {
      const count = countByCatId.get(cat.id) || 0;
      if (count > maxCatCount) {
        maxCatCount = count;
        topCategoryName = cat.name;
      }
      const pct = totalCatOrders > 0 ? Math.round((count / totalCatOrders) * 100) : 0;
      return {
        name: cat.name,
        orders: count,
        percentage: pct,
        color: CATEGORY_COLORS[idx % CATEGORY_COLORS.length],
      };
    });

    // 6. Business Summary
    const totalOrders = await prisma.order.count({
      where: { deletedAt: null },
    });

    const completionRate = totalOrders > 0 ? Math.round((completedOrders / totalOrders) * 100) : 0;

    const orderAmountAgg = await prisma.order.aggregate({
      _sum: { totalAmount: true },
      where: { deletedAt: null },
    });
    const totalOrderAmountSum = Number(orderAmountAgg._sum.totalAmount || 0);
    const avgOrderValue = totalOrders > 0 ? Math.round(totalOrderAmountSum / totalOrders) : 0;

    const paymentAgg = await prisma.payment.aggregate({
      _sum: { amount: true },
    });
    const totalRevenue = Number(paymentAgg._sum.amount || 0);

    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
    const newThisMonth = await prisma.customer.count({
      where: {
        createdAt: { gte: startOfMonth },
        deletedAt: null,
      },
    });

    return {
      summary: {
        totalCustomers,
        pendingOrders,
        completedOrders,
        todaysOrders,
      },
      weeklyOrders,
      monthlyRevenue,
      ordersByCategory,
      businessSummary: {
        totalOrders,
        completionRate,
        avgOrderValue,
        topCategory: topCategoryName,
        totalRevenue,
        newThisMonth,
      },
    };
  }
}

export const dashboardService = new DashboardService();
