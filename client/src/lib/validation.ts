export interface FieldErrors {
  [key: string]: string;
}

export function validateRegister(name: string, email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  if (name.trim().length < 2) errors.name = 'Name must be at least 2 characters.';
  if (name.trim().length > 80) errors.name = 'Name cannot exceed 80 characters.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (password.length < 8) {
    errors.password = 'Password must be at least 8 characters.';
  } else if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    errors.password = 'Include at least one letter and one number.';
  }
  return errors;
}

export function validateLogin(email: string, password: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (!password) errors.password = 'Password is required.';
  return errors;
}

export function validateTask(title: string, description: string, dueDate: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!title.trim()) errors.title = 'Task title is required.';
  else if (title.trim().length > 120) errors.title = 'Task title cannot exceed 120 characters.';
  if (description.trim().length > 2000) errors.description = 'Description cannot exceed 2000 characters.';
  if (!dueDate || Number.isNaN(Date.parse(dueDate))) errors.dueDate = 'Choose a valid due date.';
  return errors;
}
