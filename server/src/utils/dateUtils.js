/**
 * Returns UTC midnight (00:00:00.000Z) for the current calendar day.
 * Keeping overdue checks anchored to start-of-day UTC ensures a task due
 * "today" is not marked overdue before the day has passed, and guarantees
 * exact parity between MongoDB aggregation, query filters, and the UI.
 */
export function getStartOfTodayUTC(referenceDate = new Date()) {
  return new Date(Date.UTC(
    referenceDate.getUTCFullYear(),
    referenceDate.getUTCMonth(),
    referenceDate.getUTCDate(),
    0, 0, 0, 0
  ));
}

export function isTaskOverdue(task, referenceDate = new Date()) {
  if (!task || task.status === 'Completed' || !task.dueDate) {
    return false;
  }
  const due = new Date(task.dueDate);
  if (Number.isNaN(due.getTime())) {
    return false;
  }
  return due.getTime() < getStartOfTodayUTC(referenceDate).getTime();
}
