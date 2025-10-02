import { Check, ChevronRight, Edit2, type LucideIcon, MoreVertical, Trash2 } from "lucide-react";
import { useState } from "react";

import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "./ui/collapsible";
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from "./ui/dropdown-menu";
import {
	SidebarGroup,
	SidebarGroupLabel,
	SidebarMenu,
	SidebarMenuButton,
	SidebarMenuItem,
	SidebarMenuSub,
	SidebarMenuSubButton,
	SidebarMenuSubItem,
} from "./ui/sidebar";

export function NavMain({
	items,
}: {
	items: {
		title: string;
		url: string;
		icon?: LucideIcon;
		isActive?: boolean;
		items?: {
			title: string;
			url: string;
			icon?: LucideIcon;
			onClick?: () => void;
			onDelete?: () => void;
			onEdit?: (newTitle: string) => void;
			isActive?: boolean;
			subItems?: {
				title: string;
				url: string;
				onClick?: () => void;
			}[];
		}[];
	}[];
}) {
	const [editingId, setEditingId] = useState<string | null>(null);
	const [editValue, setEditValue] = useState("");
	const [expandedSubItems, setExpandedSubItems] = useState<string[]>([]);

	return (
		<SidebarGroup>
			<SidebarGroupLabel>Platform</SidebarGroupLabel>
			<SidebarMenu>
				{items.map((item) => (
					<Collapsible
						key={item.title}
						asChild
						defaultOpen={item.isActive}
						className="group/collapsible"
					>
						<SidebarMenuItem>
							<CollapsibleTrigger asChild>
								<SidebarMenuButton tooltip={item.title}>
									{item.icon && <item.icon />}
									<span>{item.title}</span>
									<ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
								</SidebarMenuButton>
							</CollapsibleTrigger>
							<CollapsibleContent>
								<SidebarMenuSub>
									{item.items?.map((subItem, index) => {
										const itemKey = `${subItem.title}-${index}`;
										const isEditing = editingId === itemKey;
										const hasSubItems = subItem.subItems && subItem.subItems.length > 0;
										const isExpanded = expandedSubItems.includes(itemKey);

										return (
											<div key={itemKey}>
												<SidebarMenuSubItem className={item.title === "Chat" ? "mb-1" : ""}>
													<SidebarMenuSubButton
														asChild={(!subItem.onClick && !hasSubItems) || isEditing}
														onClick={
															isEditing
																? undefined
																: hasSubItems
																	? () => {
																			setExpandedSubItems((prev) =>
																				prev.includes(itemKey)
																					? prev.filter((id) => id !== itemKey)
																					: [...prev, itemKey],
																			);
																		}
																	: subItem.onClick
														}
														className={
															subItem.isActive
																? "bg-sidebar-accent text-sidebar-accent-foreground"
																: ""
														}
													>
														{subItem.onClick || hasSubItems ? (
															<div className="flex items-center justify-between w-full group/chatitem">
																<div className="flex items-center gap-2 flex-1 min-w-0">
																	{subItem.icon && !isEditing && (
																		<subItem.icon className="h-4 w-4 shrink-0" />
																	)}
																	{isEditing ? (
																		<input
																			type="text"
																			value={editValue}
																			onChange={(e) => setEditValue(e.target.value)}
																			onKeyDown={(e) => {
																				if (e.key === "Enter") {
																					if (editValue.trim()) {
																						subItem.onEdit?.(editValue.trim());
																					}
																					setEditingId(null);
																					setEditValue("");
																				} else if (e.key === "Escape") {
																					setEditingId(null);
																					setEditValue("");
																				}
																			}}
																			onBlur={() => {
																				if (editValue.trim()) {
																					subItem.onEdit?.(editValue.trim());
																				}
																				setEditingId(null);
																				setEditValue("");
																			}}
																			className="flex-1 bg-transparent border-none outline-none text-sm"
																		/>
																	) : (
																		<span className="truncate">
																			{subItem.title.length > 25
																				? `${subItem.title.substring(0, 25)}...`
																				: subItem.title}
																		</span>
																	)}
																	{hasSubItems && (
																		<ChevronRight
																			className={`ml-auto h-3 w-3 transition-transform ${isExpanded ? "rotate-90" : ""}`}
																		/>
																	)}
																</div>

																{subItem.title !== "New Chat" && !hasSubItems && (
																	<div className="relative w-6 h-6 flex items-center justify-center">
																		{subItem.isActive && !isEditing && (
																			<div className="absolute w-2 h-2 rounded-full bg-blue-500 group-hover/chatitem:opacity-0 transition-opacity" />
																		)}
																		<div
																			className={`absolute ${isEditing ? "opacity-100" : "opacity-0 group-hover/chatitem:opacity-100"} transition-opacity`}
																		>
																			{isEditing ? (
																				<button
																					type="button"
																					onClick={(e) => {
																						e.stopPropagation();
																						if (editValue.trim()) {
																							subItem.onEdit?.(editValue.trim());
																						}
																						setEditingId(null);
																						setEditValue("");
																					}}
																					className="p-1 hover:bg-accent hover:text-accent-foreground rounded"
																				>
																					<Check className="h-3 w-3" />
																				</button>
																			) : (
																				<DropdownMenu>
																					<DropdownMenuTrigger asChild>
																						<button
																							type="button"
																							onClick={(e) => {
																								e.stopPropagation();
																							}}
																							className="p-1 hover:bg-accent hover:text-accent-foreground rounded"
																						>
																							<MoreVertical className="h-3 w-3" />
																						</button>
																					</DropdownMenuTrigger>
																					<DropdownMenuContent align="end" className="w-25">
																						{subItem.onEdit && (
																							<DropdownMenuItem
																								onClick={(e) => {
																									e.stopPropagation();
																									setEditingId(itemKey);
																									setEditValue(subItem.title);
																								}}
																							>
																								<Edit2 className="h-4 w-4 mr-2" />
																								Edit
																							</DropdownMenuItem>
																						)}
																						{subItem.onDelete && (
																							<DropdownMenuItem
																								variant="destructive"
																								onClick={(e) => {
																									e.stopPropagation();
																									subItem.onDelete?.();
																								}}
																							>
																								<Trash2 className="h-4 w-4 mr-2" />
																								Delete
																							</DropdownMenuItem>
																						)}
																					</DropdownMenuContent>
																				</DropdownMenu>
																			)}
																		</div>
																	</div>
																)}
															</div>
														) : (
															<a href={subItem.url} className="flex items-center gap-2">
																{subItem.icon && <subItem.icon className="h-4 w-4 shrink-0" />}
																<span>{subItem.title}</span>
															</a>
														)}
													</SidebarMenuSubButton>
												</SidebarMenuSubItem>

												{hasSubItems && isExpanded && (
													<div className="ml-4 mt-1">
														{subItem.subItems?.map((nestedItem, nestedIndex) => (
															<SidebarMenuSubItem
																key={`${itemKey}-${nestedIndex}`}
																className="mb-1"
															>
																<SidebarMenuSubButton
																	onClick={nestedItem.onClick}
																	className="text-sm"
																>
																	<span>{nestedItem.title}</span>
																</SidebarMenuSubButton>
															</SidebarMenuSubItem>
														))}
													</div>
												)}
											</div>
										);
									})}
								</SidebarMenuSub>
							</CollapsibleContent>
						</SidebarMenuItem>
					</Collapsible>
				))}
			</SidebarMenu>
		</SidebarGroup>
	);
}
