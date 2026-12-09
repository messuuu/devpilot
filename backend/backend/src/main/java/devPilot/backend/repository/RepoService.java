package devPilot.backend.repository;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import devPilot.backend.dto.IndexStatusResponse;
import devPilot.backend.dto.RepositoryResponse;
import devPilot.backend.entity.Repository;
import devPilot.backend.entity.User;
import devPilot.backend.exceptions.NotFoundException;
import devPilot.backend.repository.services.UserServices;
import devPilot.backend.repository.services.github.GithubApiClient;
import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class RepoService {

    private final RepositoryRepository repositoryRepository;
    private final UserServices userService;
    private final GithubApiClient githubApiClient;

    @Transactional
    public List<RepositoryResponse> syncRepositories(UUID userId) {
        User user = userService.requiredById(userId);
        String accessToken = userService.decryptAccessToken(user);

        List<Map<String, Object>> remoteRepositories =
                githubApiClient.listUserRepos(accessToken);

        List<Repository> repositoriesToSave = new ArrayList<>();

        for (Map<String, Object> remote : remoteRepositories) {
            Long githubRepoId = toLong(remote.get("id"));
            if (githubRepoId == null) {
                continue;
            }

            Repository repository = repositoryRepository
                    .findByUserIdAndGithubRepoId(userId, githubRepoId)
                    .orElseGet(Repository::new);

            String fullName = asString(remote.get("full_name"));
            String[] nameParts = fullName == null
                    ? new String[0]
                    : fullName.split("/", 2);

            Map<String, Object> ownerData = asMap(remote.get("owner"));

            String owner = nameParts.length > 0
                    ? nameParts[0]
                    : asString(ownerData.get("login"));

            String name = nameParts.length > 1
                    ? nameParts[1]
                    : asString(remote.get("name"));

            repository.setUserId(userId);
            repository.setGithubRepoId(githubRepoId);
            repository.setOwner(owner);
            repository.setName(name);
            repository.setFullName(fullName);
            repository.setPrivate(Boolean.TRUE.equals(remote.get("private")));
            repository.setDefaultBranch(
                    asString(remote.get("default_branch")) != null
                            ? asString(remote.get("default_branch"))
                            : "main");
            repository.setLanguage(asString(remote.get("language")));
            repository.setHtmlUrl(asString(remote.get("html_url")));
            repository.setDescription(asString(remote.get("description")));
            repository.setUpdatedAt(Instant.now());

            repositoriesToSave.add(repository);
        }

        return repositoryRepository.saveAll(repositoriesToSave)
                .stream()
                .map(RepositoryResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<RepositoryResponse> getRepositories(UUID userId) {
        return repositoryRepository.findByUserIdOrderByFullNameAsc(userId)
                .stream()
                .map(RepositoryResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public IndexStatusResponse status(UUID repositoryId, UUID userId) {
        Repository repository = requireOwned(repositoryId, userId);

        return new IndexStatusResponse(
                repository.getId(),
                repository.getIndexStatus(),
                repository.getFilesTotal(),
                repository.getFilesProcessed(),
                repository.getChunkCount(),
                repository.getIndexedAt(),
                repository.getErrorMessage());
    }

    public Repository requireOwned(UUID repositoryId, UUID userId) {
        return repositoryRepository.findByIdAndUserId(repositoryId, userId)
                .orElseThrow(() -> new NotFoundException("Repository not found"));
    }

    private static Map<String, Object> asMap(Object value) {
        if (value instanceof Map<?, ?> map) {
            @SuppressWarnings("unchecked")
            Map<String, Object> typedMap = (Map<String, Object>) map;
            return typedMap;
        }

        return Map.of();
    }

    private static String asString(Object value) {
        return value == null ? null : String.valueOf(value);
    }

    private static Long toLong(Object value) {
        if (value instanceof Number number) {
            return number.longValue();
        }

        if (value instanceof String string) {
            try {
                return Long.parseLong(string);
            } catch (NumberFormatException ignored) {
                return null;
            }
        }

        return null;
    }
}
