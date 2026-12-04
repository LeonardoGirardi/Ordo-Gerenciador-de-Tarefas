export interface User {
  id: number;
  name: string;
  email: string;
  createdAt: string;
}

export interface Credentials {
  email: string;
  password: string;
}

export interface RegisterPayload extends Credentials {
  name: string;
}

export interface SessionResponse {
  user: User;
  accessToken: string;
}
