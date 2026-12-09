package devPilot.backend.repository.services.ai;

import java.util.List;

import devPilot.backend.dto.CitationDto;

public record RetrievedContext(
        List<CitationDto> citations,
        String contextText
) {
    public RetrievedContext {
        citations = citations == null ? List.of() : List.copyOf(citations);
        contextText = contextText == null ? "" : contextText;
    }
}