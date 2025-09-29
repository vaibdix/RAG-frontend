import { Skeleton } from "./ui/skeleton";

export function ChatMessageSkeleton() {
	return (
		<div className="space-y-4">
			<div className="flex gap-3 justify-end">
				<div className="flex-1 max-w-[80%] space-y-2">
					<Skeleton className="h-4 w-3/4 ml-auto" />
					<Skeleton className="h-4 w-full" />
					<Skeleton className="h-4 w-5/6 ml-auto" />
				</div>
			</div>

			<div className="flex gap-3">
				<Skeleton className="size-8 rounded-full flex-shrink-0" />
				<div className="flex-1 space-y-2">
					<Skeleton className="h-4 w-full" />
					<Skeleton className="h-4 w-5/6" />
					<Skeleton className="h-4 w-4/5" />
					<Skeleton className="h-4 w-3/4" />
				</div>
			</div>
		</div>
	);
}

export function ChatListSkeleton() {
	return (
		<div className="space-y-4 p-4">
			{[1, 2, 3].map((i) => (
				<ChatMessageSkeleton key={i} />
			))}
		</div>
	);
}

export function DocumentListSkeleton() {
	return (
		<div className="space-y-3 p-4">
			{[1, 2, 3, 4].map((i) => (
				<div key={i} className="flex items-center gap-3 p-3 rounded-lg border">
					<Skeleton className="size-10 rounded" />
					<div className="flex-1 space-y-2">
						<Skeleton className="h-4 w-3/4" />
						<Skeleton className="h-3 w-1/2" />
					</div>
				</div>
			))}
		</div>
	);
}

export function SidebarSkeleton() {
	return (
		<div className="space-y-2 p-2">
			{[1, 2, 3, 4, 5].map((i) => (
				<div key={i} className="flex items-center gap-2 p-2 rounded-lg">
					<Skeleton className="size-4 rounded" />
					<Skeleton className="h-4 flex-1" />
				</div>
			))}
		</div>
	);
}
