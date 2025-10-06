import { Camera, KeyRound, User } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";
import { useAuthStore } from "../stores/authStore";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { Button } from "./ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { Input } from "./ui/input";
import { Label } from "./ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./ui/tabs";

interface UserSettingsModalProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
}

export function UserSettingsModal({ open, onOpenChange }: UserSettingsModalProps) {
	const { user, logout, updateProfile, token } = useAuthStore();
	const [isLoading, setIsLoading] = useState(false);
	const avatarUrlId = useId();
	const usernameId = useId();
	const emailId = useId();
	const currentPasswordId = useId();
	const newPasswordId = useId();
	const confirmPasswordId = useId();

	// Profile form state
	const [profileForm, setProfileForm] = useState({
		username: user?.username || "",
		email: user?.email || "",
		avatar_url: user?.avatar_url || "",
	});

	// Password form state
	const [passwordForm, setPasswordForm] = useState({
		current_password: "",
		new_password: "",
		confirm_password: "",
	});

	const handleProfileUpdate = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);

		try {
			const response = await fetch("/api/auth/update-profile", {
				method: "PUT",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`,
				},
				body: JSON.stringify({
					username: profileForm.username,
					email: profileForm.email,
					avatar_url: profileForm.avatar_url,
				}),
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.detail || "Failed to update profile");
			}

			const updatedUser = await response.json();
			updateProfile(updatedUser);
			toast.success("Profile updated successfully!");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Failed to update profile");
		} finally {
			setIsLoading(false);
		}
	};

	const handlePasswordChange = async (e: React.FormEvent) => {
		e.preventDefault();

		if (passwordForm.new_password !== passwordForm.confirm_password) {
			toast.error("New passwords do not match");
			return;
		}

		if (passwordForm.new_password.length < 8) {
			toast.error("New password must be at least 8 characters long");
			return;
		}

		setIsLoading(true);

		try {
			const response = await fetch("/api/auth/change-password", {
				method: "PUT",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${token}`,
				},
				body: JSON.stringify({
					current_password: passwordForm.current_password,
					new_password: passwordForm.new_password,
				}),
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.detail || "Failed to change password");
			}

			toast.success("Password changed successfully! Please log in with your new password.");

			// Reset form
			setPasswordForm({
				current_password: "",
				new_password: "",
				confirm_password: "",
			});

			onOpenChange(false);

			setTimeout(() => {
				logout();
			}, 1000);
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Failed to change password");
		} finally {
			setIsLoading(false);
		}
	};

	const handleCancel = () => {
		setProfileForm({
			username: user?.username || "",
			email: user?.email || "",
			avatar_url: user?.avatar_url || "",
		});
		setPasswordForm({
			current_password: "",
			new_password: "",
			confirm_password: "",
		});
		onOpenChange(false);
	};

	const getInitials = (username: string) => {
		return username.substring(0, 2).toUpperCase();
	};

	const handleOpenChange = (open: boolean) => {
		if (open) {
			setProfileForm({
				username: user?.username || "",
				email: user?.email || "",
				avatar_url: user?.avatar_url || "",
			});
		}
		onOpenChange(open);
	};

	return (
		<Dialog open={open} onOpenChange={handleOpenChange}>
			<DialogContent className="sm:max-w-[500px]">
				<DialogHeader>
					<DialogTitle>User Settings</DialogTitle>
					<DialogDescription>Manage your account settings and preferences.</DialogDescription>
				</DialogHeader>

				<Tabs defaultValue="profile" className="w-full">
					<TabsList className="grid w-full grid-cols-2">
						<TabsTrigger value="profile" className="flex items-center gap-2">
							<User className="h-4 w-4" />
							Profile
						</TabsTrigger>
						<TabsTrigger value="password" className="flex items-center gap-2">
							<KeyRound className="h-4 w-4" />
							Password
						</TabsTrigger>
					</TabsList>

					<TabsContent value="profile">
						<form onSubmit={handleProfileUpdate} className="space-y-4">
							<div className="flex flex-col items-center space-y-4">
								<div className="relative">
									<Avatar className="h-20 w-20">
										<AvatarImage src={profileForm.avatar_url} alt={profileForm.username} />
										<AvatarFallback>{getInitials(profileForm.username)}</AvatarFallback>
									</Avatar>
									<Button
										type="button"
										size="icon"
										variant="outline"
										className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full"
										onClick={() => {
											toast.info("Avatar upload coming soon!");
										}}
									>
										<Camera className="h-4 w-4" />
									</Button>
								</div>
							</div>

							<div className="space-y-2">
								<Label htmlFor={avatarUrlId}>Avatar URL</Label>
								<Input
									id={avatarUrlId}
									type="url"
									placeholder="https://example.com/avatar.jpg"
									value={profileForm.avatar_url}
									onChange={(e) =>
										setProfileForm((prev) => ({
											...prev,
											avatar_url: e.target.value,
										}))
									}
									disabled={isLoading}
								/>
							</div>

							<div className="space-y-2">
								<Label htmlFor={usernameId}>Username</Label>
								<Input
									id={usernameId}
									type="text"
									value={profileForm.username}
									onChange={(e) =>
										setProfileForm((prev) => ({
											...prev,
											username: e.target.value,
										}))
									}
									required
									disabled={isLoading}
								/>
							</div>

							<div className="space-y-2">
								<Label htmlFor={emailId}>Email</Label>
								<Input
									id={emailId}
									type="email"
									value={profileForm.email}
									onChange={(e) =>
										setProfileForm((prev) => ({
											...prev,
											email: e.target.value,
										}))
									}
									required
									disabled={isLoading}
								/>
							</div>

							<div className="flex justify-end gap-2 pt-4">
								<Button type="button" variant="outline" onClick={handleCancel} disabled={isLoading}>
									Cancel
								</Button>
								<Button type="submit" disabled={isLoading}>
									{isLoading ? "Updating..." : "Update Profile"}
								</Button>
							</div>
						</form>
					</TabsContent>

					<TabsContent value="password">
						<form onSubmit={handlePasswordChange} className="space-y-4">
							<div className="space-y-2">
								<Label htmlFor={currentPasswordId}>Current Password</Label>
								<Input
									id={currentPasswordId}
									type="password"
									value={passwordForm.current_password}
									onChange={(e) =>
										setPasswordForm((prev) => ({
											...prev,
											current_password: e.target.value,
										}))
									}
									required
									disabled={isLoading}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor={newPasswordId}>New Password</Label>
								<Input
									id={newPasswordId}
									type="password"
									value={passwordForm.new_password}
									onChange={(e) =>
										setPasswordForm((prev) => ({
											...prev,
											new_password: e.target.value,
										}))
									}
									required
									disabled={isLoading}
									minLength={8}
								/>
							</div>
							<div className="space-y-2">
								<Label htmlFor={confirmPasswordId}>Confirm New Password</Label>
								<Input
									id={confirmPasswordId}
									type="password"
									value={passwordForm.confirm_password}
									onChange={(e) =>
										setPasswordForm((prev) => ({
											...prev,
											confirm_password: e.target.value,
										}))
									}
									required
									disabled={isLoading}
									minLength={8}
								/>
							</div>

							<div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
								<p className="text-sm text-yellow-800">
									You will be logged out after changing your password.
								</p>
							</div>

							<div className="flex justify-end gap-2 pt-4">
								<Button type="button" variant="outline" onClick={handleCancel} disabled={isLoading}>
									Cancel
								</Button>
								<Button type="submit" disabled={isLoading}>
									{isLoading ? "Changing..." : "Change Password"}
								</Button>
							</div>
						</form>
					</TabsContent>
				</Tabs>
			</DialogContent>
		</Dialog>
	);
}
