import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AuthTestPage from "./pages/AuthTestPage";
import RootLayout from "./RootLayout";

const HomePage = lazy(() => import("./pages/Home"));
const ChatPage = lazy(() => import("./pages/ChatPage"));
const AccountPage = lazy(() => import("./pages/AccountPage"));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage"));

function App() {
	return (
		<BrowserRouter>
			<RootLayout>
				<Suspense fallback={null}>
					<Routes>
						<Route path="/" element={<HomePage />} />
						<Route path="/chat/:chatId" element={<ChatPage />} />
						<Route path="/account" element={<AccountPage />} />
						<Route path="/auth-test" element={<AuthTestPage />} />
						<Route path="/reset-password" element={<ResetPasswordPage />} />
						<Route path="*" element={<Navigate to="/" replace />} />
					</Routes>
				</Suspense>
			</RootLayout>
		</BrowserRouter>
	);
}

export default App;
