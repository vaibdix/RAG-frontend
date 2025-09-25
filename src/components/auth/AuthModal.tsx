import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "../ui/dialog";
import { ForgotPasswordForm } from "./ForgotPasswordForm";
import { LoginForm } from "./LoginForm";
import { RegisterForm } from "./RegisterForm";

interface AuthModalProps {
	isOpen: boolean;
	onClose: () => void;
}

export function AuthModal({ isOpen, onClose }: AuthModalProps) {
	const [authMode, setAuthMode] = useState<"login" | "register" | "forgot">("login");

	const switchToRegister = () => setAuthMode("register");
	const switchToLogin = () => setAuthMode("login");
	const switchToForgotPassword = () => setAuthMode("forgot");

	const handleSuccess = () => {
		onClose();
	};

	return (
		<Dialog open={isOpen} onOpenChange={onClose}>
			<DialogContent className="sm:max-w-md">
				<DialogHeader>
					<DialogTitle className="sr-only">
						{authMode === "login"
							? "Sign In"
							: authMode === "register"
								? "Sign Up"
								: "Forgot Password"}
					</DialogTitle>
					<DialogDescription className="sr-only">
						{authMode === "login"
							? "Enter your credentials to sign into your account"
							: authMode === "register"
								? "Create a new account to get started"
								: "Reset your password"}
					</DialogDescription>
				</DialogHeader>
				{authMode === "login" ? (
					<LoginForm
						onSwitchToRegister={switchToRegister}
						onSwitchToForgotPassword={switchToForgotPassword}
						onSuccess={handleSuccess}
					/>
				) : authMode === "register" ? (
					<RegisterForm onSwitchToLogin={switchToLogin} onSuccess={handleSuccess} />
				) : (
					<ForgotPasswordForm onBackToLogin={switchToLogin} />
				)}
			</DialogContent>
		</Dialog>
	);
}
