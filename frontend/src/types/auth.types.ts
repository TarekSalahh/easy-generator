export interface User {
  id: string;
  email: string;
  name: string;
}

export interface AuthResult {
  accessToken: string;
  user: User;
}

export interface ApiResponse<T> {
  data: T;
  timestamp: string;
}

export interface ApiError {
  statusCode: number;
  message: string | string[];
  error: string;
  timestamp: string;
  path: string;
}
