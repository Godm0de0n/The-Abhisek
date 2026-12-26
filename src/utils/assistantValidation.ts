export interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface AssistantChatRequest {
  message: string;
  history: ChatHistoryTurn[];
}

export type ValidationResult =
  | { ok: true; data: AssistantChatRequest }
  | { ok: false; error: string };

const MAX_MESSAGE_LENGTH = 1000;
const MAX_HISTORY_TURNS = 12;
const MAX_TURN_LENGTH = 2000;

export function validateAssistantPayload(body: unknown): ValidationResult {
  if (!body || typeof body !== 'object') {
    return { ok: false, error: 'Request body must be a JSON object.' };
  }

  const record = body as Record<string, unknown>;
  if (typeof record.message !== 'string') {
    return { ok: false, error: 'A text message is required.' };
  }

  const trimmedMessage = record.message.trim();
  if (!trimmedMessage) {
    return { ok: false, error: 'Please enter a question before sending.' };
  }
  if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
    return {
      ok: false,
      error: `Message is too long (maximum ${MAX_MESSAGE_LENGTH} characters).`,
    };
  }

  const sanitizedHistory: ChatHistoryTurn[] = [];
  if (record.history !== undefined) {
    if (!Array.isArray(record.history)) {
      return { ok: false, error: 'Conversation history must be an array.' };
    }
    const recent = record.history.slice(-MAX_HISTORY_TURNS);
    for (const item of recent) {
      if (!item || typeof item !== 'object') {
        return { ok: false, error: 'Invalid history entry.' };
      }
      const turn = item as Record<string, unknown>;
      if (turn.role !== 'user' && turn.role !== 'assistant') {
        return { ok: false, error: 'Invalid history role.' };
      }
      if (typeof turn.text !== 'string') {
        return { ok: false, error: 'Invalid history message text.' };
      }
      const text = turn.text.trim();
      if (text) {
        sanitizedHistory.push({
          role: turn.role,
          text: text.slice(0, MAX_TURN_LENGTH),
        });
      }
    }
  }

  return {
    ok: true,
    data: {
      message: trimmedMessage,
      history: sanitizedHistory,
    },
  };
}

export function buildConversationInput(
  message: string,
  history: ChatHistoryTurn[]
): string {
  if (history.length === 0) {
    return message;
  }
  const transcript = history
    .map((turn) => `${turn.role === 'user' ? 'Visitor' : 'Assistant'}: ${turn.text}`)
    .join('\n');
  return `Previous conversation:\n${transcript}\n\nVisitor's new question: ${message}`;
}
