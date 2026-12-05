export interface LoginDto {
  username: string;
  password?: string;
}

export interface RegisterDto {
  username: string;
  fullName: string;
  email?: string | null;
  password?: string;
}

export interface UpdateProfileDto {
  fullName?: string;
  username?: string;
  password?: string;
}
