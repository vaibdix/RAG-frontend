import { create } from "zustand";
import { createJSONStorage, devtools, persist } from "zustand/middleware";
import { immer } from "zustand/middleware/immer";
import { LoginResponseSchema, type User, UserSchema } from "../schemas";
import { ValidationError } from "../utils/apiClient";
import { handleSuccess } from "../utils/errorHandler";
import { safeParseWithLogging } from "../utils/zodHelpers";

interface AuthState {
	token: string | null;
	user: User | null;
	loading: boolean;
	error: string | null;
	isAuthenticated: boolean;

	setToken: (token: string | null) => void;
	setUser: (user: User | null) => void;
	setLoading: (loading: boolean) => void;
	setError: (error: string | null) => void;
	login: (username: string, password: string) => Promise<boolean>;
	register: (username: string, email: string, password: string) => Promise<boolean>;
	logout: () => void;
	checkAuth: () => Promise<void>;
	fetchUserData: (authToken: string) => Promise<void>;
	updateProfile: (updatedUser: User) => void;
	clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
	devtools(
		persist(
			immer((set, get) => ({
				token: null,
				user: null,
				loading: false,
				error: null,

				get isAuthenticated() {
					const state = get();
					return !!(state?.token && state?.user);
				},

				setToken: (token) =>
					set((state) => {
						state.token = token;
					}),

				setUser: (user) =>
					set((state) => {
						state.user = user;
					}),

				setLoading: (loading) =>
					set((state) => {
						state.loading = loading;
					}),

				setError: (error) =>
					set((state) => {
						state.error = error;
					}),

				clearError: () =>
					set((state) => {
						state.error = null;
					}),

				updateProfile: (updatedUser: User) =>
					set((state) => {
						state.user = updatedUser;
					}),

				login: async (username: string, password: string): Promise<boolean> => {
					set((state) => {
						state.loading = true;
						state.error = null;
					});

					const API_BASE_URL = import.meta.env.VITE_FASTAPI_BACKEND_URL || "http://localhost:8000";

					try {
						const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
							method: "POST",
							headers: {
								"Content-Type": "application/json",
							},
							body: JSON.stringify({ username, password }),
						});

						if (response.ok) {
							const rawData = await response.json();
							const validation = safeParseWithLogging(LoginResponseSchema, rawData, "login");
							if (!validation.success) {
								throw new ValidationError(
									"Login response validation failed",
									validation.error.issues,
								);
							}

							const data = validation.data;
							const accessToken = data.access_token;

							set((state) => {
								state.token = accessToken;
								state.loading = false;
								state.error = null;
							});

							if (typeof window !== "undefined") {
								localStorage.setItem("auth_token", accessToken);
							}

							await get().fetchUserData(accessToken);

							if (typeof window !== "undefined") {
								setTimeout(async () => {
									const { useChatStore } = await import("./chatStore");
									useChatStore.getState().clearLocalChats();
									useChatStore.getState().refreshChats();
								}, 100);
							}

							handleSuccess("Welcome back! Successfully logged in.");
							return true;
						} else {
							const errorData = await response.json();
							set((state) => {
								state.error = errorData.detail || "Login failed";
								state.loading = false;
							});
							return false;
						}
					} catch (err) {
						console.error("Login error:", err);
						set((state) => {
							state.error = "Network error. Please try again.";
							state.loading = false;
						});
						return false;
					}
				},

				register: async (username: string, email: string, password: string): Promise<boolean> => {
					set((state) => {
						state.loading = true;
						state.error = null;
					});

					const API_BASE_URL = import.meta.env.VITE_FASTAPI_BACKEND_URL || "http://localhost:8000";

					try {
						const response = await fetch(`${API_BASE_URL}/api/auth/register`, {
							method: "POST",
							headers: {
								"Content-Type": "application/json",
							},
							body: JSON.stringify({ username, email, password }),
						});

						if (response.ok) {
							return await get().login(username, password);
						} else {
							const errorData = await response.json();
							set((state) => {
								state.error = errorData.detail || "Registration failed";
								state.loading = false;
							});
							return false;
						}
					} catch (err) {
						set((state) => {
							state.error = "Network error. Please try again.";
							state.loading = false;
						});
						return false;
					}
				},

				logout: () => {
					set((state) => {
						state.token = null;
						state.user = null;
						state.error = null;
					});

					if (typeof window !== "undefined") {
						setTimeout(async () => {
							const { useChatStore } = await import("./chatStore");
							useChatStore.getState().clearServerChats();
						}, 50);
					}

					if (typeof window !== "undefined") {
						localStorage.removeItem("auth_token");
					}

					if (typeof window !== "undefined") {
						window.location.reload();
					}
				},
				fetchUserData: async (authToken: string): Promise<void> => {
					const API_BASE_URL = import.meta.env.VITE_FASTAPI_BACKEND_URL || "http://localhost:8000";

					try {
						const response = await fetch(`${API_BASE_URL}/api/auth/me`, {
							headers: {
								Authorization: `Bearer ${authToken}`,
							},
						});

						if (response.ok) {
							const rawData = await response.json();
							const validation = UserSchema.safeParse(rawData);
							if (!validation.success) {
								console.error("User data validation failed:", validation.error.issues);
								set((state) => {
									state.user = rawData;
									state.error = null;
								});
								return;
							}

							const userData = validation.data;
							set((state) => {
								state.user = userData;
								state.error = null;
							});
						} else {
							get().logout();
						}
					} catch (err) {
						get().logout();
					} finally {
						set((state) => {
							state.loading = false;
						});
					}
				},

				checkAuth: async (): Promise<void> => {
					if (typeof window !== "undefined") {
						const savedToken = localStorage.getItem("auth_token");
						if (savedToken) {
							set((state) => {
								state.token = savedToken;
								state.loading = true;
							});
							await get().fetchUserData(savedToken);
						} else {
							set((state) => {
								state.loading = false;
							});
						}
					} else {
						set((state) => {
							state.loading = false;
						});
					}
				},
			})),
			{
				name: "auth-storage",
				storage: createJSONStorage(() => localStorage),
				partialize: (state) => ({
					token: state.token,
					user: state.user,
				}),
			},
		),
		{
			name: "auth-store",
		},
	),
);
