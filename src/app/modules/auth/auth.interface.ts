export type UserRole = "attendee" | "organizer";

export type PublicUser = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
  created_at: Date;
  updated_at: Date;
};
