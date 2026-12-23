import mongoose from 'mongoose';
import { Task } from '../models/Task.js';
import { getStartOfTodayUTC, isTaskOverdue } from '../utils/dateUtils.js';

export async function getDashboardStats(req, res, next) {
  try {
    const userId = new mongoose.Types.ObjectId(req.user._id);
    const startOfToday = getStartOfTodayUTC();

    const [facet] = await Task.aggregate([
      { $match: { user: userId } },
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                totalTasks: { $sum: 1 },
                pendingTasks: {
                  $sum: { $cond: [{ $eq: ['$status', 'Pending'] }, 1, 0] },
                },
                inProgressTasks: {
                  $sum: { $cond: [{ $eq: ['$status', 'In Progress'] }, 1, 0] },
                },
                completedTasks: {
                  $sum: { $cond: [{ $eq: ['$status', 'Completed'] }, 1, 0] },
                },
                overdueTasks: {
                  $sum: {
                    $cond: [
                      {
                        $and: [
                          { $ne: ['$status', 'Completed'] },
                          { $lt: ['$dueDate', startOfToday] },
                        ],
                      },
                      1,
                      0,
                    ],
                  },
                },
              },
            },
          ],
          priorities: [
            {
              $group: {
                _id: '$priority',
                count: { $sum: 1 },
              },
            },
          ],
          upcomingTasks: [
            { $match: { status: { $ne: 'Completed' } } },
            { $sort: { dueDate: 1, createdAt: -1 } },
            { $limit: 5 },
          ],
          recentTasks: [
            { $sort: { updatedAt: -1 } },
            { $limit: 5 },
          ],
        },
      },
    ]);

    const rawTotals = facet?.totals?.[0] || {
      totalTasks: 0,
      pendingTasks: 0,
      inProgressTasks: 0,
      completedTasks: 0,
      overdueTasks: 0,
    };

    const priorityBreakdown = { Low: 0, Medium: 0, High: 0 };
    for (const row of facet?.priorities || []) {
      if (row._id in priorityBreakdown) {
        priorityBreakdown[row._id] = row.count;
      }
    }

    const formatDoc = (doc) => ({
      id: String(doc._id),
      title: doc.title,
      priority: doc.priority,
      status: doc.status,
      dueDate: doc.dueDate,
      updatedAt: doc.updatedAt,
      createdAt: doc.createdAt,
      isOverdue: isTaskOverdue(doc),
    });

    const completionRate = rawTotals.totalTasks > 0
      ? Math.round((rawTotals.completedTasks / rawTotals.totalTasks) * 100)
      : 0;

    return res.status(200).json({
      success: true,
      data: {
        totalTasks: rawTotals.totalTasks,
        pendingTasks: rawTotals.pendingTasks,
        inProgressTasks: rawTotals.inProgressTasks,
        completedTasks: rawTotals.completedTasks,
        overdueTasks: rawTotals.overdueTasks,
        completionRate,
        priorityBreakdown,
        upcomingTasks: (facet?.upcomingTasks || []).map(formatDoc),
        recentTasks: (facet?.recentTasks || []).map(formatDoc),
        asOf: startOfToday.toISOString(),
      },
    });
  } catch (error) {
    return next(error);
  }
}
