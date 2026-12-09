package devPilot.backend.controllers;

import java.util.List;
import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import devPilot.backend.config.security.CurrentUser;
import devPilot.backend.dto.IndexStatusResponse;
import devPilot.backend.dto.RepositoryResponse;
import devPilot.backend.exceptions.NotFoundException;
import devPilot.backend.repository.RepoService;
import devPilot.backend.repository.services.indexing.IndexingService;
import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/api/repos")
@RequiredArgsConstructor
public class RepoController {

    private final CurrentUser currentUser;
    private final RepoService repoService;
    private final IndexingService indexingService;

    @GetMapping
    public List<RepositoryResponse> list(
            @RequestParam(defaultValue = "true") boolean refresh) {

        UUID userId = currentUser.require().getUserId();

        if (refresh) {
            return repoService.syncRepositories(userId);
        }

        return repoService.getRepositories(userId);
    }

    @GetMapping("/{id}")
    public RepositoryResponse get(@PathVariable UUID id) {
        UUID userId = currentUser.require().getUserId();

        return repoService.getRepositories(userId)
                .stream()
                .filter(repository -> repository.id().equals(id))
                .findFirst()
                .orElseThrow(() -> new NotFoundException("Repository not found"));
    }

    @PostMapping("/{id}/index")
    public RepositoryResponse startIndexing(@PathVariable UUID id) {
        UUID userId = currentUser.require().getUserId();
        return RepositoryResponse.from(
                indexingService.startIndexing(id, userId)
        );
    }

    @GetMapping("/{id}/status")
    public IndexStatusResponse status(@PathVariable UUID id) {
        UUID userId = currentUser.require().getUserId();
        return repoService.status(id, userId);
    }
}
