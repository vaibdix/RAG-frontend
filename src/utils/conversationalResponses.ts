// Basic conversational responses for common user interactions
export interface ConversationalResponse {
	isConversational: boolean;
	response?: string;
}

const _GREETINGS = [
	"hi",
	"hello",
	"hey",
	"good morning",
	"good afternoon",
	"good evening",
	"greetings",
	"howdy",
	"what's up",
	"whats up",
];

const _HELP_QUERIES = [
	"help",
	"what can you do",
	"what can you help me with",
	"what are your capabilities",
	"how do you work",
	"what do you do",
	"how can you help",
	"what is this",
	"how does this work",
	"what can i do here",
	"features",
	"capabilities",
];

const _GOODBYE = [
	"bye",
	"goodbye",
	"see you",
	"farewell",
	"catch you later",
	"take care",
	"see you later",
	"until next time",
	"adios",
	"au revoir",
];

const _THANKS = [
	"thank you",
	"thanks",
	"thank",
	"thx",
	"ty",
	"much appreciated",
	"appreciate it",
	"grateful",
	"cheers",
];

const _GREETING_RESPONSES = [
	"Hi there! I'm your RAG assistant. I can help you find information from your uploaded documents. What would you like to know?",
	"Hello! I'm here to help you search through your documents and answer questions. How can I assist you today?",
	"Hey! I can help you find answers from your document collection. What are you looking for?",
	"Greetings! I'm your document search assistant. Ask me anything about your uploaded files!",
];

const _HELP_RESPONSES = [
	`I'm a RAG (Retrieval-Augmented Generation) assistant that can help you with:

• **Document Search**: I can search through your uploaded documents to find relevant information
• **Question Answering**: Ask me questions about content in your documents and I'll provide detailed answers
• **Document Upload**: Use the "Upload Docs" button to add new PDF documents to search through
• **Contextual Responses**: I provide answers based on the most relevant sections of your documents

Try asking me something like:
- "What are the main topics covered in my documents?"
- "Tell me about [specific topic]"
- "What does the document say about [subject]?"

What would you like to know about your documents?`,
];

const _GOODBYE_RESPONSES = [
	"Goodbye! Feel free to come back anytime if you have questions about your documents.",
	"See you later! I'll be here whenever you need help searching your documents.",
	"Take care! Come back anytime to explore your document collection.",
	"Farewell! Your documents and I will be here when you return.",
];

const _THANKS_RESPONSES = [
	"You're welcome! Happy to help you find information in your documents.",
	"Glad I could help! Let me know if you have any other questions about your documents.",
	"My pleasure! I'm here whenever you need to search through your documents.",
	"Anytime! Feel free to ask more questions about your document collection.",
];

function normalizeText(text: string): string {
	return text
		.toLowerCase()
		.trim()
		.replace(/[^\w\s]/g, "");
}

function _containsPattern(text: string, patterns: string[]): boolean {
	const normalized = normalizeText(text);
	return patterns.some((pattern) => {
		const normalizedPattern = normalizeText(pattern);
		return normalized.includes(normalizedPattern) || normalized === normalizedPattern;
	});
}

function _getRandomResponse(responses: string[]): string {
	return responses[Math.floor(Math.random() * responses.length)];
}

export function checkConversationalResponse(_query: string): ConversationalResponse {
	// Temporarily disable conversational responses to test RAG system
	// TODO: Re-enable with more restrictive matching after testing citations
	return { isConversational: false };

	/* Original implementation - uncomment after testing
  const trimmedQuery = query.trim();

  // Skip conversational responses for longer queries that might contain these words in context
  if (trimmedQuery.length > 10) {
    return { isConversational: false };
  }

  // Only match exact short queries to avoid intercepting real questions
  const normalizedQuery = normalizeText(trimmedQuery);

  // Check for exact greetings only (very short, standalone)
  if (GREETINGS.some(greeting => normalizeText(greeting) === normalizedQuery)) {
    return {
      isConversational: true,
      response: getRandomResponse(GREETING_RESPONSES),
    };
  }

  // Check for exact help queries only 
  if (HELP_QUERIES.some(help => normalizeText(help) === normalizedQuery)) {
    return {
      isConversational: true,
      response: getRandomResponse(HELP_RESPONSES),
    };
  }

  // Check for exact goodbye only
  if (GOODBYE.some(bye => normalizeText(bye) === normalizedQuery)) {
    return {
      isConversational: true,
      response: getRandomResponse(GOODBYE_RESPONSES),
    };
  }

  // Check for exact thanks only
  if (THANKS.some(thanks => normalizeText(thanks) === normalizedQuery)) {
    return {
      isConversational: true,
      response: getRandomResponse(THANKS_RESPONSES),
    };
  }

  return { isConversational: false };
  */
}
