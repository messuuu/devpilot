import { api, type ChatMessage } from "@/lib/api";

type StreamHandlers = {
  onUserMessage: (message: ChatMessage) => void;
  onToken: (token: string) => void;
  onAssistantMessage: (message: ChatMessage) => void;
};

export async function streamChatMessage(
  sessionId: string,
  content: string,
  handlers: StreamHandlers,
  signal?: AbortSignal
): Promise<void> {
  const response = await api.sendMessage(sessionId, content, signal);

  if (!response.body) {
    throw new Error("The server returned an empty chat stream");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let assistantMessageReceived = false;

  while (true) {
    const { value, done } = await reader.read();

    if (done) {
      break;
    }

    buffer += decoder.decode(value, { stream: true });
    buffer = buffer.replace(/\r\n/g, "\n");

    let boundary = buffer.indexOf("\n\n");
    while (boundary !== -1) {
      const eventText = buffer.slice(0, boundary);
      buffer = buffer.slice(boundary + 2);
      assistantMessageReceived =
        dispatchEvent(eventText, handlers) || assistantMessageReceived;
      boundary = buffer.indexOf("\n\n");
    }
  }

  buffer += decoder.decode();
  if (buffer.trim()) {
    assistantMessageReceived =
      dispatchEvent(buffer, handlers) || assistantMessageReceived;
  }

  if (!assistantMessageReceived) {
    throw new Error("The chat stream ended before an assistant reply arrived.");
  }
}

function dispatchEvent(
  eventText: string,
  handlers: StreamHandlers
): boolean {
  let eventName = "message";
  const dataLines: string[] = [];

  for (const line of eventText.split("\n")) {
    if (line.startsWith("event:")) {
      eventName = line.slice("event:".length).trim();
    } else if (line.startsWith("data:")) {
      dataLines.push(line.slice("data:".length).trimStart());
    }
  }

  const data = dataLines.join("\n");
  if (!data) return false;

  switch (eventName) {
    case "user_message":
      handlers.onUserMessage(JSON.parse(data) as ChatMessage);
      return false;

    case "token":
      handlers.onToken(data);
      return false;

    case "assistant_message":
      handlers.onAssistantMessage(JSON.parse(data) as ChatMessage);
      return true;

    case "chat_error":
      throw new Error(data || "The assistant could not generate a reply.");

    default:
      return false;
  }
}
