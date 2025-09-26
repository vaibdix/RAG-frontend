import { Camera, Eye, EyeOff } from "lucide-react";
import { useId, useState } from "react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "../components/ui/avatar";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { useAuthStore } from "../stores/authStore";

const BACKEND_URL = import.meta.env.VITE_FASTAPI_BACKEND_URL || "http://localhost:8000";

export default function AccountPage() {
	const { user, updateProfile } = useAuthStore();
	const [isLoading, setIsLoading] = useState(false);

	const _usernameId = useId();
	const _emailId = useId();
	const _avatarUrlId = useId();
	const _currentPasswordId = useId();
	const _newPasswordId = useId();
	const _confirmPasswordId = useId();
	const _deleteAccountPasswordId = useId();

	const [profileForm, setProfileForm] = useState({
		username: user?.username || "",
		email: user?.email || "",
		avatar_url: user?.avatar_url || "",
	});

	const [passwordForm, setPasswordForm] = useState({
		current_password: "",
		new_password: "",
		confirm_password: "",
	});

	const [showPasswords, setShowPasswords] = useState({
		current: false,
		new: false,
		confirm: false,
	});

	const handleProfileUpdate = async (e: React.FormEvent) => {
		e.preventDefault();
		setIsLoading(true);

		try {
			const response = await fetch(`${BACKEND_URL}/api/auth/profile`, {
				method: "PUT",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
				},
				body: JSON.stringify(profileForm),
			});

			if (!response.ok) {
				const error = await response.json();
				throw new Error(error.detail || "Failed to update profile");
			}

			const updatedUser = await response.json();
			updateProfile(updatedUser);
			toast.success("Profile updated successfully");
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

		if (passwordForm.new_password.length < 6) {
			toast.error("New password must be at least 6 characters");
			return;
		}

		setIsLoading(true);

		try {
			const response = await fetch(`${BACKEND_URL}/api/auth/change-password`, {
				method: "PUT",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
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

			toast.success("Password changed successfully");
			setPasswordForm({
				current_password: "",
				new_password: "",
				confirm_password: "",
			});
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Failed to change password");
		} finally {
			setIsLoading(false);
		}
	};

	const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		if (!file) return;

		if (file.size > 5 * 1024 * 1024) {
			toast.error("Avatar file size must be less than 5MB");
			return;
		}

		if (!file.type.startsWith("image/")) {
			toast.error("Please select an image file");
			return;
		}

		setIsLoading(true);

		try {
			const formData = new FormData();
			formData.append("file", file);

			const uploadResponse = await fetch(`${BACKEND_URL}/api/upload-avatar`, {
				method: "POST",
				headers: {
					Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
				},
				body: formData,
			});

			if (!uploadResponse.ok) {
				throw new Error("Failed to upload avatar");
			}

			const { avatar_url } = await uploadResponse.json();

			setProfileForm((prev) => ({ ...prev, avatar_url }));

			const updateResponse = await fetch(`${BACKEND_URL}/api/auth/profile`, {
				method: "PUT",
				headers: {
					"Content-Type": "application/json",
					Authorization: `Bearer ${localStorage.getItem("auth_token")}`,
				},
				body: JSON.stringify({ avatar_url }),
			});

			if (!updateResponse.ok) {
				throw new Error("Failed to update profile with new avatar");
			}

			const updatedUser = await updateResponse.json();
			updateProfile(updatedUser);
			toast.success("Avatar updated successfully");
		} catch (error) {
			toast.error(error instanceof Error ? error.message : "Failed to upload avatar");
		} finally {
			setIsLoading(false);
		}
	};

	if (!user) {
		return (
			<div className="container mx-auto py-8">
				<Card>
					<CardContent className="p-6">
						<p>Please log in to access your account settings.</p>
					</CardContent>
				</Card>
			</div>
		);
	}

	return (
		<div className="container mx-auto py-8 max-w-4xl">
			<div className="mb-8">
				<h1 className="text-3xl font-bold">Account Settings</h1>
				<p className="text-muted-foreground">Manage your account settings and preferences.</p>
			</div>

			<Tabs defaultValue="profile" className="space-y-6">
				<TabsList className="grid w-full grid-cols-2">
					<TabsTrigger value="profile">Profile</TabsTrigger>
					<TabsTrigger value="security">Security</TabsTrigger>
				</TabsList>

				<TabsContent value="profile">
					<Card>
						<CardHeader>
							<CardTitle>Profile Information</CardTitle>
							<CardDescription>Update your personal information and avatar.</CardDescription>
						</CardHeader>
						<CardContent className="space-y-6">
							{/* Avatar Section */}
							<div className="flex items-center space-x-4">
								<Avatar className="h-20 w-20">
									<AvatarImage src={profileForm.avatar_url} alt={user.username} />
									<AvatarFallback className="text-lg">
										{user.username.charAt(0).toUpperCase()}
									</AvatarFallback>
								</Avatar>
								<div>
									<Label htmlFor="avatar-upload" className="cursor-pointer">
										<Button
											variant="outline"
											size="sm"
											className="flex items-center space-x-2"
											asChild
										>
											<span>
												<Camera className="h-4 w-4" />
												<span>Change Avatar</span>
											</span>
										</Button>
									</Label>
									<input
										id="avatar-upload"
										type="file"
										accept="image/*"
										onChange={handleAvatarUpload}
										className="hidden"
									/>
									<p className="text-xs text-muted-foreground mt-1">
										Max file size: 5MB. Supported formats: JPG, PNG, GIF
									</p>
								</div>
							</div>

							{/* Profile Form */}
							<form onSubmit={handleProfileUpdate} className="space-y-4">
								<div className="grid grid-cols-1 md:grid-cols-2 gap-4">
									<div className="space-y-2">
										<Label htmlFor="username">Username</Label>
										<Input
											id="username"
											value={profileForm.username}
											onChange={(e) =>
												setProfileForm((prev) => ({
													...prev,
													username: e.target.value,
												}))
											}
											required
										/>
									</div>
									<div className="space-y-2">
										<Label htmlFor="email">Email</Label>
										<Input
											id="email"
											type="email"
											value={profileForm.email}
											onChange={(e) =>
												setProfileForm((prev) => ({
													...prev,
													email: e.target.value,
												}))
											}
											required
										/>
									</div>
								</div>
								<div className="space-y-2">
									<Label htmlFor="avatar_url">Avatar URL (optional)</Label>
									<Input
										id="avatar_url"
										type="url"
										value={profileForm.avatar_url}
										onChange={(e) =>
											setProfileForm((prev) => ({
												...prev,
												avatar_url: e.target.value,
											}))
										}
										placeholder="https://example.com/avatar.jpg"
									/>
								</div>
								<Button type="submit" disabled={isLoading}>
									{isLoading ? "Updating..." : "Update Profile"}
								</Button>
							</form>
						</CardContent>
					</Card>
				</TabsContent>

				<TabsContent value="security">
					<Card>
						<CardHeader>
							<CardTitle>Security Settings</CardTitle>
							<CardDescription>Manage your password and security preferences.</CardDescription>
						</CardHeader>
						<CardContent>
							<form onSubmit={handlePasswordChange} className="space-y-4">
								<div className="space-y-2">
									<Label htmlFor="current_password">Current Password</Label>
									<div className="relative">
										<Input
											id="current_password"
											type={showPasswords.current ? "text" : "password"}
											value={passwordForm.current_password}
											onChange={(e) =>
												setPasswordForm((prev) => ({
													...prev,
													current_password: e.target.value,
												}))
											}
											required
										/>
										<Button
											type="button"
											variant="ghost"
											size="sm"
											className="absolute right-0 top-0 h-full px-3 py-2"
											onClick={() =>
												setShowPasswords((prev) => ({
													...prev,
													current: !prev.current,
												}))
											}
										>
											{showPasswords.current ? (
												<EyeOff className="h-4 w-4" />
											) : (
												<Eye className="h-4 w-4" />
											)}
										</Button>
									</div>
								</div>
								<div className="space-y-2">
									<Label htmlFor="new_password">New Password</Label>
									<div className="relative">
										<Input
											id="new_password"
											type={showPasswords.new ? "text" : "password"}
											value={passwordForm.new_password}
											onChange={(e) =>
												setPasswordForm((prev) => ({
													...prev,
													new_password: e.target.value,
												}))
											}
											required
											minLength={6}
										/>
										<Button
											type="button"
											variant="ghost"
											size="sm"
											className="absolute right-0 top-0 h-full px-3 py-2"
											onClick={() =>
												setShowPasswords((prev) => ({
													...prev,
													new: !prev.new,
												}))
											}
										>
											{showPasswords.new ? (
												<EyeOff className="h-4 w-4" />
											) : (
												<Eye className="h-4 w-4" />
											)}
										</Button>
									</div>
								</div>
								<div className="space-y-2">
									<Label htmlFor="confirm_password">Confirm New Password</Label>
									<div className="relative">
										<Input
											id="confirm_password"
											type={showPasswords.confirm ? "text" : "password"}
											value={passwordForm.confirm_password}
											onChange={(e) =>
												setPasswordForm((prev) => ({
													...prev,
													confirm_password: e.target.value,
												}))
											}
											required
											minLength={6}
										/>
										<Button
											type="button"
											variant="ghost"
											size="sm"
											className="absolute right-0 top-0 h-full px-3 py-2"
											onClick={() =>
												setShowPasswords((prev) => ({
													...prev,
													confirm: !prev.confirm,
												}))
											}
										>
											{showPasswords.confirm ? (
												<EyeOff className="h-4 w-4" />
											) : (
												<Eye className="h-4 w-4" />
											)}
										</Button>
									</div>
								</div>
								<Button type="submit" disabled={isLoading}>
									{isLoading ? "Changing..." : "Change Password"}
								</Button>
							</form>
						</CardContent>
					</Card>
				</TabsContent>
			</Tabs>
		</div>
	);
}
