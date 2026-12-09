package devPilot.backend.repository.services;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import devPilot.backend.dto.ChatMessageRequest;
import devPilot.backend.dto.ChatMessageResponse;
import devPilot.backend.dto.ChatSessionResponse;
import devPilot.backend.dto.CitationDto;
import devPilot.backend.dto.CreateChatSessionRequest;
import devPilot.backend.entity.ChatMessage;
import devPilot.backend.entity.ChatSession;
import devPilot.backend.entity.IndexStatus;
import devPilot.backend.entity.MessageRole;
import devPilot.backend.entity.Repository;
import devPilot.backend.exceptions.BadRequestException;
import devPilot.backend.exceptions.NotFoundException;
import devPilot.backend.repository.ChatMessageRepository;
import devPilot.backend.repository.ChatSessionRepository;
import devPilot.backend.repository.RepoService;
import devPilot.backend.repository.services.ai.ChatPromptBuilder;
import devPilot.backend.repository.services.ai.ChatStreamHandler;
import devPilot.backend.repository.services.ai.CitationMapper;
import devPilot.backend.repository.services.ai.CodeContextRetriever;
import devPilot.backend.repository.services.ai.RetrievedContext;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class ChatService {

    private final ChatSessionRepository chatSessionRepository;
    private final ChatMessageRepository chatMessageRepository;
    private final RepoService repoService;
    private final CodeContextRetriever codeContextRetriever;
    private final ChatPromptBuilder chatPromptBuilder;
    private final ChatStreamHandler chatStreamHandler;
    private final CitationMapper citationMapper;

    @Transactional
    public ChatSessionResponse createSession(
            UUID userId,
            CreateChatSessionRequest request
    ) {
        Repository repository =
                repoService.requireOwned(request.repositoryId(), userId);

        if (repository.getIndexStatus() != IndexStatus.READY) {
            throw new BadRequestException(
                    "Repository must be indexed before you can start a chat"
            );
        }

        String title = request.title() != null && !request.title().isBlank()
                ? request.title().trim()
                : "Chat with " + repository.getFullName();

        ChatSession session = ChatSession.builder()
                .userId(userId)
                .repositoryId(repository.getId())
                .title(title)
                .build();

        return toSessionResponse(chatSessionRepository.save(session));
    }

    @Transactional(readOnly = true)
    public List<ChatSessionResponse> listSessions(
            UUID userId,
            UUID repositoryId
    ) {
        repoService.requireOwned(repositoryId, userId);

        return chatSessionRepository
                .findByUserIdAndRepositoryIdOrderByCreatedAtDesc(
                        userId,
                        repositoryId
                )
                .stream()
                .map(this::toSessionResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<ChatMessageResponse> listMessages(
            UUID userId,
            UUID sessionId
    ) {
        requireSessionOwned(sessionId, userId);

        return chatMessageRepository
                .findBySessionIdOrderByCreatedAtAsc(sessionId)
                .stream()
                .map(this::toMessageResponse)
                .toList();
    }

    @Transactional
    public SseEmitter streamReply(
            UUID userId,
            UUID sessionId,
            ChatMessageRequest request
    ) {
        ChatSession session = requireSessionOwned(sessionId, userId);
        Repository repository =
                repoService.requireOwned(session.getRepositoryId(), userId);

        if (repository.getIndexStatus() != IndexStatus.READY) {
            throw new BadRequestException(
                    "Repository must be indexed before you can chat with it"
            );
        }

        ChatMessage savedUserMessage = chatMessageRepository.save(
                ChatMessage.builder()
                        .sessionId(sessionId)
                        .role(MessageRole.USER)
                        .content(request.content().trim())
                        .citations("[]")
                        .build()
        );

        ChatMessageResponse userMessageResponse =
                toMessageResponse(savedUserMessage);

        RetrievedContext context = codeContextRetriever.retrieve(
                repository.getId(),
                request.content()
        );

        String systemPrompt =
                chatPromptBuilder.systemPrompt(repository.getFullName());

        String userPrompt = chatPromptBuilder.userPrompt(
                context.contextText(),
                request.content()
        );

        return chatStreamHandler.stream(
                sessionId,
                userMessageResponse,
                context.citations(),
                systemPrompt,
                userPrompt
        );
    }

    private ChatSession requireSessionOwned(UUID sessionId, UUID userId) {
        return chatSessionRepository.findByIdAndUserId(sessionId, userId)
                .orElseThrow(() ->
                        new NotFoundException("Chat session not found"));
    }

    private ChatSessionResponse toSessionResponse(ChatSession session) {
        return new ChatSessionResponse(
                session.getId(),
                session.getRepositoryId(),
                session.getTitle(),
                session.getCreatedAt()
        );
    }

    private ChatMessageResponse toMessageResponse(ChatMessage message) {
        List<CitationDto> citations =
                citationMapper.fromJson(message.getCitations());

        return new ChatMessageResponse(
                message.getId(),
                message.getRole(),
                message.getContent(),
                citations,
                message.getCreatedAt()
        );
    }
}
