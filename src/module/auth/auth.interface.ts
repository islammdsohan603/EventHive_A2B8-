export type UserRole = "attendee" | "organizer";

export interface userRigester {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}
