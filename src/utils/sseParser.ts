export interface SSEEvent {
	event: "sources" | "content" | "complete" | "error";
	data: unknown;
}

export interface ParsedSourcesEvent extends SSEEvent {
	event: "sources";
	data: Array<{
		document_id?: string;
		filename?: string;
		s3_url?: string;
		similarity_score?: number;
		page_number?: number;
		chunk_text?: string;
	}>;
}

export interface ParsedContentEvent extends SSEEvent {
	event: "content";
	data: {
		content: string;
	};
}

export interface ParsedCompleteEvent extends SSEEvent {
	event: "complete";
	data: null;
}

export interface ParsedErrorEvent extends SSEEvent {
	event: "error";
	data: {
		error: string;
	};
}

export type ParsedSSEEvent =
	| ParsedSourcesEvent
	| ParsedContentEvent
	| ParsedCompleteEvent
	| ParsedErrorEvent;

function isSourcesData(data: unknown): data is Array<{
	document_id?: string;
	filename?: string;
	s3_url?: string;
	similarity_score?: number;
	page_number?: number;
	chunk_text?: string;
}> {
	if (Array.isArray(data)) {
		return true;
	}
	if (
		typeof data === "object" &&
		data !== null &&
		"data" in data &&
		Array.isArray((data as { data: unknown }).data)
	) {
		return true;
	}
	return false;
}

function isContentData(data: unknown): data is { content: string } {
	return (
		typeof data === "object" &&
		data !== null &&
		"content" in data &&
		typeof (data as { content: unknown }).content === "string"
	);
}

function isErrorData(data: unknown): data is { error: string } {
	return (
		typeof data === "object" &&
		data !== null &&
		"error" in data &&
		typeof (data as { error: unknown }).error === "string"
	);
}

export async function* parseSSEStream(
	reader: ReadableStreamDefaultReader<Uint8Array>,
): AsyncGenerator<ParsedSSEEvent> {
	let buffer = "";
	const decoder = new TextDecoder();

	try {
		while (true) {
			const { done, value } = await reader.read();

			if (done) {
				if (buffer.trim()) {
					const event = parseSSEEvent(buffer);
					if (event) yield event;
				}
				break;
			}

			buffer += decoder.decode(value, { stream: true });

			const events = buffer.split("\n\n");

			buffer = events.pop() || "";

			for (const eventText of events) {
				if (!eventText.trim()) continue;

				const event = parseSSEEvent(eventText);
				if (event) yield event;
			}
		}
	} finally {
		reader.releaseLock();
	}
}

function parseSSEEvent(eventText: string): ParsedSSEEvent | null {
	const lines = eventText.split("\n");
	let eventType = "";
	let eventData = "";

	for (const line of lines) {
		if (line.startsWith("event:")) {
			eventType = line.slice(6).trim();
		} else if (line.startsWith("data:")) {
			eventData = line.slice(5).trim();
		}
	}

	if (!eventType || !["sources", "content", "complete", "error"].includes(eventType)) {
		return null;
	}

	let parsedData: unknown = null;
	if (eventData) {
		try {
			parsedData = JSON.parse(eventData);
		} catch (err) {
			return null;
		}
	}

	switch (eventType) {
		case "sources":
			if (isSourcesData(parsedData)) {
				const sourcesArray = Array.isArray(parsedData)
					? parsedData
					: ((parsedData as { data: unknown }).data as Array<{
							document_id?: string;
							filename?: string;
							s3_url?: string;
							similarity_score?: number;
							page_number?: number;
							chunk_text?: string;
						}>);
				return { event: "sources", data: sourcesArray };
			}

			if (
				typeof parsedData === "object" &&
				parsedData !== null &&
				"type" in parsedData &&
				(parsedData as { type: unknown }).type === "sources" &&
				"data" in parsedData
			) {
				const wrappedData = (parsedData as { data: unknown }).data;
				if (Array.isArray(wrappedData)) {
					return { event: "sources", data: wrappedData };
				}
				if (
					typeof wrappedData === "object" &&
					wrappedData !== null &&
					"data" in wrappedData &&
					Array.isArray((wrappedData as { data: unknown }).data)
				) {
					const nestedArray = (wrappedData as { data: unknown }).data as Array<{
						document_id?: string;
						filename?: string;
						s3_url?: string;
						similarity_score?: number;
						page_number?: number;
						chunk_text?: string;
					}>;
					return { event: "sources", data: nestedArray };
				}
			}

			return null;

		case "content":
			if (isContentData(parsedData)) {
				return { event: "content", data: parsedData };
			}
			return null;

		case "complete":
			return { event: "complete", data: null };

		case "error":
			if (isErrorData(parsedData)) {
				return { event: "error", data: parsedData };
			}
			return null;

		default:
			return null;
	}
}

export async function handleSSEStream(
	reader: ReadableStreamDefaultReader<Uint8Array>,
	callbacks: {
		onSources?: (sources: ParsedSourcesEvent["data"]) => void;
		onContent?: (content: string) => void;
		onComplete?: () => void;
		onError?: (error: string) => void;
	},
): Promise<void> {
	try {
		for await (const event of parseSSEStream(reader)) {
			switch (event.event) {
				case "sources":
					callbacks.onSources?.(event.data);
					break;
				case "content":
					callbacks.onContent?.(event.data.content);
					break;
				case "complete":
					callbacks.onComplete?.();
					break;
				case "error":
					callbacks.onError?.(event.data.error);
					break;
			}
		}
	} catch (err) {
		const errorMessage = err instanceof Error ? err.message : "Unknown streaming error";
		callbacks.onError?.(errorMessage);
		throw err;
	}
}
