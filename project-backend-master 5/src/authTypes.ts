interface AdminAuthRegisterResponse {
  session: string;
}

interface AdminAuthLoginResponse {
  session: string;
}

interface AdminUserDetailsResponse {
  user: {
    userId: number;
    name: string;
    email: string;
    numSuccessfulLogins: number;
    numFailedPasswordsSinceLastLogin: number;
  };
}

export { AdminAuthRegisterResponse, AdminAuthLoginResponse, AdminUserDetailsResponse };
