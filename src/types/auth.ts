export type AuthRole = 'user' | 'admin';

export type AuthPayload = {
  sub: string;
  email: string;
  role: AuthRole;
};
