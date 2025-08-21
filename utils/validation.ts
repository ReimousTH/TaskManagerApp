export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export const validateTask = (task: {
  title: string;
  description: string;
  location: string;
}): ValidationResult => {
  const errors: string[] = [];

  // Title validation
  if (!task.title.trim()) {
    errors.push('Task title is required');
  } else if (task.title.trim().length < 3) {
    errors.push('Task title must be at least 3 characters long');
  } else if (task.title.trim().length > 100) {
    errors.push('Task title cannot exceed 100 characters');
  }

  // Description validation
  if (!task.description.trim()) {
    errors.push('Task description is required');
  } else if (task.description.trim().length < 10) {
    errors.push('Description must be at least 10 characters long');
  } else if (task.description.trim().length > 500) {
    errors.push('Description cannot exceed 500 characters');
  }

  // Location validation
  if (task.location.trim().length > 200) {
    errors.push('Location cannot exceed 200 characters');
  }

  return {
    isValid: errors.length === 0,
    errors
  };
};

export const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const validateURL = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};