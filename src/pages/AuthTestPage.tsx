import { useState } from "react";
import { AuthModal } from "../components/auth/AuthModal";
import { Button } from "../components/ui/button";
import { useAuthStore } from "../stores/authStore";

export default function AuthTestPage() {
	const user = useAuthStore((state) => state.user);
	const logout = useAuthStore((state) => state.logout);
	const loading = useAuthStore((state) => state.loading);
	const [showAuthModal, setShowAuthModal] = useState(false);

	if (loading) {
		return (
			<div className="flex items-center justify-center min-h-screen">
				<div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
			</div>
		);
	}

	return (
		<div className="flex flex-col items-center justify-center min-h-screen p-8">
			<div className="max-w-md w-full space-y-6">
				<h1 className="text-3xl font-bold text-center">Authentication Test</h1>

				{user ? (
					<div className="space-y-4">
						<div className="p-4 bg-green-50 border border-green-200 rounded-lg">
							<h2 className="font-semibold text-green-800">Logged in as:</h2>
							<p className="text-green-700">Username: {user.username}</p>
							<p className="text-green-700">Email: {user.email}</p>
							<p className="text-green-700">Status: {user.is_active ? "Active" : "Inactive"}</p>
						</div>
						<Button onClick={logout} className="w-full" variant="outline">
							Logout
						</Button>
					</div>
				) : (
					<div className="space-y-4">
						<div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
							<p className="text-blue-700">
								Not logged in. Click the button below to authenticate.
							</p>
						</div>
						<Button onClick={() => setShowAuthModal(true)} className="w-full">
							Login / Register
						</Button>
					</div>
				)}

				<AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
			</div>
		</div>
	);
}
