import { useId, useState } from "react";
import { LoginRequestSchema } from "../../schemas";
import { useAuthStore } from "../../stores/authStore";
import { Alert, AlertDescription } from "../ui/alert";
import { Button } from "../ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

interface LoginFormProps {
	onSwitchToRegister: () => void;
	onSwitchToForgotPassword: () => void;
	onSuccess?: () => void;
}

export function LoginForm({
	onSwitchToRegister,
	onSwitchToForgotPassword,
	onSuccess,
}: LoginFormProps) {
	const [username, setUsername] = useState("");
	const [password, setPassword] = useState("");
	const [validationError, setValidationError] = useState<string | null>(null);
	const login = useAuthStore((state) => state.login);
	const loading = useAuthStore((state) => state.loading);
	const error = useAuthStore((state) => state.error);
	const usernameId = useId();
	const passwordId = useId();

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setValidationError(null);

		// Validate input using Zod
		const validation = LoginRequestSchema.safeParse({ username, password });
		if (!validation.success) {
			const firstError = validation.error.issues[0];
			setValidationError(firstError.message);
			return;
		}

		const success = await login(validation.data.username, validation.data.password);
		if (success && onSuccess) {
			onSuccess();
		}
	};

	return (
		<Card className="w-full max-w-md mx-auto">
			<CardHeader>
				<CardTitle>Sign In</CardTitle>
				<CardDescription>Enter your credentials to access your account</CardDescription>
			</CardHeader>
			<CardContent>
				<form onSubmit={handleSubmit} className="space-y-4">
					{(error || validationError) && (
						<Alert variant="destructive">
							<AlertDescription>{validationError || error}</AlertDescription>
						</Alert>
					)}

					<div className="space-y-2">
						<Label htmlFor={usernameId}>Username</Label>
						<Input
							id={usernameId}
							type="text"
							value={username}
							onChange={(e) => setUsername(e.target.value)}
							placeholder="Enter your username"
							required
						/>
					</div>

					<div className="space-y-2">
						<Label htmlFor={passwordId}>Password</Label>
						<Input
							id={passwordId}
							type="password"
							value={password}
							onChange={(e) => setPassword(e.target.value)}
							placeholder="Enter your password"
							required
						/>
					</div>

					<Button type="submit" className="w-full" disabled={loading}>
						{loading ? "Signing in..." : "Sign In"}
					</Button>

					<div className="text-center text-sm">
						<button
							type="button"
							onClick={onSwitchToForgotPassword}
							className="text-primary hover:underline"
						>
							Forgot password?
						</button>
					</div>

					<div className="text-center text-sm">
						Don&apos;t have an account?{" "}
						<button
							type="button"
							onClick={onSwitchToRegister}
							className="text-primary hover:underline"
						>
							Sign up
						</button>
					</div>
				</form>
			</CardContent>
		</Card>
	);
}
