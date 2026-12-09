package devPilot.backend.repository.services.ai;

import java.util.List;
import java.util.Map;

import org.springframework.ai.document.Document;
import org.springframework.stereotype.Component;

import devPilot.backend.dto.CitationDto;
import tools.jackson.core.JacksonException;
import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.json.JsonMapper;

@Component
public class CitationMapper {

    private final JsonMapper jsonMapper;

    public CitationMapper(JsonMapper jsonMapper) {
        this.jsonMapper = jsonMapper;
    }

    public CitationDto fromDocument(Document document) {
        if (document == null) {
            throw new IllegalArgumentException("Document cannot be null");
        }

        Map<String, Object> metadata = document.getMetadata();

        String filePath = stringVal(metadata.get("filePath"));
        String language = stringVal(metadata.get("language"));

        return new CitationDto(
                filePath,
                intVal(metadata.get("startLine")),
                intVal(metadata.get("endLine")),
                language
        );
    }

    public String toJson(List<CitationDto> citations) {
        try {
            return jsonMapper.writeValueAsString(citations);
        } catch (JacksonException e) {
            return "[]";
        }
    }

    public List<CitationDto> fromJson(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }

        try {
            return jsonMapper.readValue(json, new TypeReference<List<CitationDto>>() {});
        } catch (JacksonException e) {
            return List.of();
        }
    }

    private static String stringVal(Object value) {
        return value == null ? null : String.valueOf(value);
    }

    private static Integer intVal(Object value) {
        if (value instanceof Number number) {
            return number.intValue();
        }

        if (value == null) {
            return null;
        }

        try {
            return Integer.valueOf(String.valueOf(value));
        } catch (NumberFormatException ignored) {
            return null;
        }
    }
}