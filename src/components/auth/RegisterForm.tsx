import { useId, useState } from "react";
import { RegisterRequestSchema } from "../../schemas";
import { useAuthStore } from "../../stores/authStore";
import { Alert, AlertDescription } from "../ui/alert";
import { Button } from "../ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

interface RegisterFormProps {
	onSwitchToLogin: () => void;
	onSuccess?: () => void;
}

export function RegisterForm({ onSwitchToLogin, onSuccess }: RegisterFormProps) {
	const [username, setUsername] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [confirmPassword, setConfirmPassword] = useState("");
	const [localError, setLocalError] = useState<string | null>(null);
	const register = useAuthStore((state) => state.register);
	const loading = useAuthStore((state) => state.loading);
	const error = useAuthStore((state) => state.error);
	const usernameId = useId();
	const emailId = useId();
	const passwordId = useId();
	const confirmPasswordId = useId();

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setLocalError(null);

		if (!username || !email || !password || !confirmPassword) {
			setLocalError("All fields are required");
			return;
		}

		if (password !== confirmPassword) {
			setLocalError("Passwords do not match");
			return;
		}

		// Validate input using Zod
		const validation = RegisterRequestSchema.safeParse({ username, email, password });
		if (!validation.success) {
			const firstError = validation.error.issues[0];
			setLocalError(firstError.message);
			return;
		}

		const success = await register(
			validation.data.username,
			validation.data.email,
			validation.data.password,
		);
		if (success && onSuccess) {
			onSuccess();
		}
	};

	const displayError = localError || error;

	return (
		<Card className="w-full max-w-md mx-auto">
			<CardHeader>
				<CardTitle>Sign Up</CardTitle>
				<CardDescription>Create a new account to get started</CardDescription>
			</CardHeader>
			<CardContent>
				<form onSubmit={handleSubmit} className="space-y-4">
					{displayError && (
						<Alert variant="destructive">
							<AlertDescription>{displayError}</AlertDescription>
						</Alert>
					)}

					<div className="space-y-2">
						<Label htmlFor={usernameId}>Username</Label>
						<Input
							id={usernameId}
							type="text"
							value={username}
							onChange={(e) => setUsername(e.target.value)}
							placeholder="Choose a username"
							required
						/>
					</div>

					<div className="space-y-2">
						<Label htmlFor={emailId}>Email</Label>
						<Input
							id={emailId}
							type="email"
							value={email}
							onChange={(e) => setEmail(e.target.value)}
							placeholder="Enter your email"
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
							placeholder="Choose a password"
							required
						/>
					</div>

					<div className="space-y-2">
						<Label htmlFor={confirmPasswordId}>Confirm Password</Label>
						<Input
							id={confirmPasswordId}
							type="password"
							value={confirmPassword}
							onChange={(e) => setConfirmPassword(e.target.value)}
							placeholder="Confirm your password"
							required
						/>
					</div>

					<Button type="submit" className="w-full" disabled={loading}>
						{loading ? "Creating account..." : "Sign Up"}
					</Button>

					<div className="text-center text-sm">
						Already have an account?{" "}
						<button
							type="button"
							onClick={onSwitchToLogin}
							className="text-primary hover:underline"
						>
							Sign in
						</button>
					</div>
				</form>
			</CardContent>
		</Card>
	);
}
