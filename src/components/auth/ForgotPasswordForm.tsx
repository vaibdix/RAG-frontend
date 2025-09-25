import { ArrowLeft } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";

interface ForgotPasswordFormProps {
	onBackToLogin: () => void;
}

export function ForgotPasswordForm({ onBackToLogin }: ForgotPasswordFormProps) {
	const [email, setEmail] = useState("");
	const [isLoading, setIsLoading] = useState(false);
	const [isSubmitted, setIsSubmitted] = useState(false);
	const emailId = useId();

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);

		try {
			const response = await fetch("/api/auth/forgot-password", {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
				},
				body: JSON.stringify({ email }),
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.detail || "Failed to send reset email");
			}

			setIsSubmitted(true);
			toast.success("Password reset instructions sent to your email");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Failed to send reset email");
		} finally {
			setIsLoading(false);
		}
	};

	if (isSubmitted) {
		return (
			<div className="space-y-6">
				<div className="space-y-2 text-center">
					<h1 className="text-2xl font-semibold tracking-tight">Check your email</h1>
					<p className="text-sm text-muted-foreground">
						We&apos;ve sent password reset instructions to {email}
					</p>
				</div>
				<div className="space-y-4">
					<p className="text-sm text-center text-muted-foreground">
						Didn&apos;t receive the email? Check your spam folder or try again.
					</p>
					<div className="flex space-x-2">
						<Button variant="outline" className="flex-1" onClick={() => setIsSubmitted(false)}>
							Try different email
						</Button>
						<Button variant="outline" className="flex-1" onClick={onBackToLogin}>
							<ArrowLeft className="h-4 w-4 mr-2" />
							Back to login
						</Button>
					</div>
				</div>
			</div>
		);
	}

	return (
		<div className="space-y-6">
			<div className="space-y-2 text-center">
				<h1 className="text-2xl font-semibold tracking-tight">Forgot password?</h1>
				<p className="text-sm text-muted-foreground">
					Enter your email address and we&apos;ll send you a link to reset your password.
				</p>
			</div>
			<form onSubmit={handleSubmit} className="space-y-4">
				<div className="space-y-2">
					<Label htmlFor={emailId}>Email</Label>
					<Input
						id={emailId}
						placeholder="name@example.com"
						type="email"
						value={email}
						onChange={(e) => setEmail(e.target.value)}
						required
						disabled={isLoading}
					/>
				</div>
				<Button type="submit" className="w-full" disabled={isLoading}>
					{isLoading ? "Sending..." : "Send reset link"}
				</Button>
			</form>
			<div className="text-center">
				<Button
					variant="ghost"
					size="sm"
					onClick={onBackToLogin}
					className="text-sm text-muted-foreground hover:text-foreground"
				>
					<ArrowLeft className="h-4 w-4 mr-2" />
					Back to login
				</Button>
			</div>
		</div>
	);
}
