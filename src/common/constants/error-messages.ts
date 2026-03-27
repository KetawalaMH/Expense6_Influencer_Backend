export const ERROR_MESSAGES = {
  // General
  INTERNAL_SERVER_ERROR: 'Internal server error occurred.',
  VALIDATION_FAILED: 'Validation failed.',
  UNAUTHORIZED_ACCESS: 'Unauthorized access.',
  INVALID_REQUEST: 'Invalid request.',
  OPERATION_FAILED: 'Operation failed.',
  DATA_NOT_FOUND: 'Data not found.',
  DATABASE_ERROR: 'Database operation failed.',

  // User
  USER_NOT_FOUND: 'User not found.',
  USER_ALREADY_EXISTS: 'User already exists.',
  USER_CREATION_FAILED: 'Failed to create user.',
  USER_SAVE_FAILED: 'Failed to save user data.',
  USER_NOT_ACTIVE: 'User account is not active.',
  USER_EMAIL_ALREADY_EXISTS: 'Email already exists.',
  USER_UPDATE_FAILED: 'Failed to update user.',

  // Auth
  INVALID_TOKEN: 'Invalid or expired token.',
  TOKEN_EXPIRED: 'Token has expired.',
  TOKEN_MISSING: 'Authorization token is missing.',
  INVALID_CREDENTIALS: 'Invalid email or password.',
  LOGIN_FAILED: 'Login failed.',
  LOGOUT_FAILED: 'Logout failed.',
  AUTH_DATA_FAILED: 'Failed to retrieve authentication data.',
} as const;

export type ErrorMessageKey = keyof typeof ERROR_MESSAGES;
