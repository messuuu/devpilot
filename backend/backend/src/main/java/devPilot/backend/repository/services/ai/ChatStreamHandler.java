package devPilot.backend.repository.services.ai;

import java.io.IOException;
import java.util.List;
import java.util.UUID;

import org.springframework.ai.chat.client.ChatClient;
import org.springframework.ai.chat.model.ChatModel;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import devPilot.backend.dto.ChatMessageResponse;
import devPilot.backend.dto.CitationDto;
import devPilot.backend.entity.ChatMessage;
import devPilot.backend.entity.MessageRole;
import devPilot.backend.repository.ChatMessageRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Component
@RequiredArgsConstructor
@Slf4j
public class ChatStreamHandler {

    private final ChatModel chatModel;
    private final ChatMessageRepository chatMessageRepository;
    private final CitationMapper citationMapper;

    public SseEmitter stream(
            UUID sessionId,
            ChatMessageResponse savedUserMessage,
            List<CitationDto> citations,
            String systemPrompt,
            String userPrompt
    ) {
        SseEmitter emitter = new SseEmitter(RagSettings.STREAM_TIMEOUT_MS);
        StringBuilder fullReply = new StringBuilder();
        List<CitationDto> safeCitations =
                citations == null ? List.of() : List.copyOf(citations);

        try {
            emitter.send(
                    SseEmitter.event()
                            .name("user_message")
                            .data(savedUserMessage, MediaType.APPLICATION_JSON)
            );

            ChatClient.builder(chatModel)
                    .build()
                    .prompt()
                    .system(systemPrompt)
                    .user(userPrompt)
                    .stream()
                    .content()
                    .doOnNext(token -> appendToken(emitter, fullReply, token))
                    .doOnError(error -> failStream(emitter, sessionId, error))
                    .doOnComplete(() ->
                            completeStream(emitter, sessionId, fullReply, safeCitations)
                    )
                    .subscribe();
        } catch (Exception error) {
            failStream(emitter, sessionId, error);
        }

        return emitter;
    }

    private void appendToken(
            SseEmitter emitter,
            StringBuilder fullReply,
            String token
    ) {
        fullReply.append(token);

        try {
            emitter.send(
                    SseEmitter.event()
                            .name("token")
                            .data(token, MediaType.TEXT_PLAIN)
            );
        } catch (IOException error) {
            throw new IllegalStateException("Could not send chat token", error);
        }
    }

    private void completeStream(
            SseEmitter emitter,
            UUID sessionId,
            StringBuilder fullReply,
            List<CitationDto> citations
    ) {
        try {
            ChatMessage assistantMessage = chatMessageRepository.save(
                    ChatMessage.builder()
                            .sessionId(sessionId)
                            .role(MessageRole.ASSISTANT)
                            .content(fullReply.toString())
                            .citations(citationMapper.toJson(citations))
                            .build()
            );

            ChatMessageResponse response = new ChatMessageResponse(
                    assistantMessage.getId(),
                    assistantMessage.getRole(),
                    assistantMessage.getContent(),
                    citationMapper.fromJson(assistantMessage.getCitations()),
                    assistantMessage.getCreatedAt()
            );

            emitter.send(
                    SseEmitter.event()
                            .name("assistant_message")
                            .data(response, MediaType.APPLICATION_JSON)
            );

            emitter.complete();
        } catch (Exception error) {
            failStream(emitter, sessionId, error);
        }
    }

    private void failStream(
            SseEmitter emitter,
            UUID sessionId,
            Throwable error
    ) {
        log.error("Chat stream failed for session {}", sessionId, error);

        try {
            emitter.send(
                    SseEmitter.event()
                            .name("chat_error")
                            .data(
                                    "The assistant could not generate a reply. " +
                                            "Check the backend log for the cause.",
                                    MediaType.TEXT_PLAIN
                            )
            );
            // Close normally after the chat_error event so the browser receives
            // a complete SSE response instead of ERR_INCOMPLETE_CHUNKED_ENCODING.
            emitter.complete();
        } catch (Exception sendError) {
            error.addSuppressed(sendError);
            emitter.completeWithError(error);
        }
    }
}
