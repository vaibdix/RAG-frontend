import { Menu, Search } from "lucide-react";
import { useEffect, useState } from "react";
import { ChatSearch } from "./chat-search";
import { ModeToggle } from "./mode-toogle";
import { SearchTrigger } from "./search-trigger";
import { Button } from "./ui/button";
import { SidebarTrigger } from "./ui/sidebar";

export function Header() {
	const [searchOpen, setSearchOpen] = useState(false);

	useEffect(() => {
		const down = (e: KeyboardEvent) => {
			if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
				e.preventDefault();
				setSearchOpen((open) => !open);
			}
		};

		document.addEventListener("keydown", down);
		return () => document.removeEventListener("keydown", down);
	}, []);

	return (
		<>
			<div className="absolute top-4 left-4 z-50">
				<SidebarTrigger>
					<Button variant="ghost" size="icon" className="h-9 w-9">
						<Menu className="h-4 w-4" />
					</Button>
				</SidebarTrigger>
			</div>

			<div className="absolute top-4 right-4 z-50 flex items-center gap-4">
				{/* Mobile Search Button */}
				<Button
					variant="ghost"
					size="icon"
					onClick={() => setSearchOpen(true)}
					className="md:hidden h-9 w-9"
				>
					<Search size={16} />
				</Button>

				<div className="hidden md:block">
					<SearchTrigger onClick={() => setSearchOpen(true)} />
				</div>
				<ModeToggle />
			</div>

			<ChatSearch open={searchOpen} onOpenChange={setSearchOpen} />
		</>
	);
}
