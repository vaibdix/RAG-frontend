import { Toaster } from "sonner";
import { QueryProvider } from "./components/QueryProvider";
import { StoreInitializer } from "./components/StoreInitializer";
import { ThemeProvider } from "./components/theme-provider";
import { SidebarProvider } from "./components/ui/sidebar";

export default function RootLayout({ children }: { children: React.ReactNode }) {
	return (
		<QueryProvider>
			<ThemeProvider
				attribute="class"
				defaultTheme="system"
				enableSystem
				disableTransitionOnChange
				storageKey="rag-theme"
				themes={["light", "dark", "system", "funk"]}
			>
				<StoreInitializer />
				<Toaster position="top-right" richColors closeButton />
				<SidebarProvider>{children}</SidebarProvider>
			</ThemeProvider>
		</QueryProvider>
	);
}
