export type UserRole = "attendee" | "organizer";

export type PublicUser = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
};

export type UserWithPassword = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  password: string;
};

export type LoginResult = {
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
    role: UserRole;
  };
};
