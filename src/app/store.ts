import type { User } from "../shared/types/api.types";

const sessionStorageKey = "cellphone-shop-session";

export type AuthSession = {
  accessToken: string;
  refreshToken: string;
  user: User;
};

function isAuthSession(value: unknown): value is AuthSession {
  if (!value || typeof value !== "object") {
    return false;
  }

  const session = value as Partial<AuthSession>;
  return (
    typeof session.accessToken === "string" &&
    typeof session.refreshToken === "string" &&
    typeof session.user?.id === "string" &&
    typeof session.user.email === "string" &&
    typeof session.user.displayName === "string"
  );
}

export const sessionStore = {
  getSession(): AuthSession | null {
    const rawSession = localStorage.getItem(sessionStorageKey);

    if (!rawSession) {
      return null;
    }

    try {
      const parsedSession: unknown = JSON.parse(rawSession);
      return isAuthSession(parsedSession) ? parsedSession : null;
    } catch {
      return null;
    }
  },

  setSession(session: AuthSession): void {
    localStorage.setItem(sessionStorageKey, JSON.stringify(session));
  },

  clearSession(): void {
    localStorage.removeItem(sessionStorageKey);
  }
};
