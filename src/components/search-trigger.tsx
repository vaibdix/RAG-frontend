import { Search } from "lucide-react";
import { cn } from "../lib/utils";
import { Button } from "./ui/button";

interface SearchTriggerProps {
	onClick: () => void;
	className?: string;
}

export function SearchTrigger({ onClick, className }: SearchTriggerProps) {
	return (
		<Button
			variant="outline"
			onClick={onClick}
			className={cn(
				"relative h-9 w-9 p-0 rounded-md border bg-muted/50 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground",
				className,
			)}
		>
			<Search className="h-4 w-4" />
		</Button>
	);
}
