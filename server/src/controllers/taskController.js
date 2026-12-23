import mongoose from 'mongoose';
import { Task } from '../models/Task.js';
import { ApiError } from '../utils/ApiError.js';
import { getStartOfTodayUTC, isTaskOverdue } from '../utils/dateUtils.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function createTask(req, res, next) {
  try {
    const { title, description, priority, status, dueDate } = req.body;
    const task = await Task.create({
      user: req.user._id,
      title,
      description,
      priority,
      status,
      dueDate,
    });

    return res.status(201).json({
      success: true,
      message: 'Task created successfully.',
      data: task.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function getTasks(req, res, next) {
  try {
    const { q, status, priority, overdue, sort, order } = req.query;
    const match = { user: new mongoose.Types.ObjectId(req.user._id) };

    if (status && status !== 'All') {
      match.status = status;
    }

    if (priority && priority !== 'All') {
      match.priority = priority;
    }

    if (overdue === 'true') {
      match.status = { $ne: 'Completed' };
      match.dueDate = { $lt: getStartOfTodayUTC() };
    } else if (overdue === 'false') {
      match.$or = [
        { status: 'Completed' },
        { dueDate: { $gte: getStartOfTodayUTC() } },
      ];
    }

    if (q) {
      const regex = new RegExp(escapeRegex(q), 'i');
      const searchCond = [{ title: regex }, { description: regex }];
      if (match.$or) {
        match.$and = [{ $or: match.$or }, { $or: searchCond }];
        delete match.$or;
      } else {
        match.$or = searchCond;
      }
    }

    const sortDir = order === 'desc' ? -1 : 1;
    let tasks;

    if (sort === 'priority') {
      const docs = await Task.aggregate([
        { $match: match },
        {
          $addFields: {
            priorityRank: {
              $switch: {
                branches: [
                  { case: { $eq: ['$priority', 'High'] }, then: 3 },
                  { case: { $eq: ['$priority', 'Medium'] }, then: 2 },
                  { case: { $eq: ['$priority', 'Low'] }, then: 1 },
                ],
                default: 0,
              },
            },
          },
        },
        { $sort: { priorityRank: sortDir, dueDate: 1, createdAt: -1 } },
        { $project: { priorityRank: 0 } },
      ]);
      tasks = docs.map((doc) => ({
        id: String(doc._id),
        user: String(doc.user),
        title: doc.title,
        description: doc.description,
        priority: doc.priority,
        status: doc.status,
        dueDate: doc.dueDate,
        createdAt: doc.createdAt,
        updatedAt: doc.updatedAt,
        isOverdue: isTaskOverdue(doc),
      }));
    } else {
      const sortSpec = { [sort]: sortDir, createdAt: -1 };
      const docs = await Task.find(match).sort(sortSpec);
      tasks = docs.map((doc) => doc.toJSON());
    }

    return res.status(200).json({
      success: true,
      count: tasks.length,
      data: tasks,
    });
  } catch (error) {
    return next(error);
  }
}

export async function getTaskById(req, res, next) {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
    if (!task) {
      throw new ApiError(404, 'Task not found.');
    }

    return res.status(200).json({
      success: true,
      data: task.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function updateTask(req, res, next) {
  try {
    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: req.body },
      { returnDocument: 'after', runValidators: true }
    );

    if (!task) {
      throw new ApiError(404, 'Task not found.');
    }

    return res.status(200).json({
      success: true,
      message: 'Task updated successfully.',
      data: task.toJSON(),
    });
  } catch (error) {
    return next(error);
  }
}

export async function deleteTask(req, res, next) {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!task) {
      throw new ApiError(404, 'Task not found.');
    }

    return res.status(200).json({
      success: true,
      message: 'Task deleted successfully.',
      data: { id: String(task._id) },
    });
  } catch (error) {
    return next(error);
  }
}
