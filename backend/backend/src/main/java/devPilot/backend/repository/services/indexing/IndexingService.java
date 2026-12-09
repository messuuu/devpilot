package devPilot.backend.repository.services.indexing;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Executor;

import org.springframework.ai.document.Document;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.ai.vectorstore.filter.FilterExpressionBuilder;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import devPilot.backend.entity.IndexStatus;
import devPilot.backend.entity.Repository;
import devPilot.backend.entity.User;
import devPilot.backend.exceptions.NotFoundException;
import devPilot.backend.repository.RepositoryRepository;
import devPilot.backend.repository.services.UserServices;
import devPilot.backend.repository.services.ai.RagSettings;
import devPilot.backend.repository.services.github.GitHubRateLimiter;
import devPilot.backend.repository.services.github.GithubApiClient;
import lombok.extern.slf4j.Slf4j;

@Service
@Slf4j
public class IndexingService {

    private static final int VECTOR_BATCH_SIZE = 32;
    private static final int PROGRESS_EVERY_N_FILES = 5;

    private final RepositoryRepository repositoryRepository;
    private final UserServices userService;
    private final GithubApiClient githubApiClient;
    private final CodeFileFilter fileFilter;
    private final codeChunker codeChunker;
    private final GitHubRateLimiter rateLimiter;
    private final VectorStore vectorStore;
    private final Executor indexingExecutor;
    private final long maxFileBytes;

    public IndexingService(
            RepositoryRepository repositoryRepository,
            UserServices userService,
            GithubApiClient githubApiClient,
            CodeFileFilter fileFilter,
            codeChunker codeChunker,
            GitHubRateLimiter rateLimiter,
            VectorStore vectorStore,
            @Qualifier("indexingExecutor") Executor indexingExecutor,
            @Value("${app.indexing.max-file-bytes:102400}") long maxFileBytes
    ) {
        this.repositoryRepository = repositoryRepository;
        this.userService = userService;
        this.githubApiClient = githubApiClient;
        this.fileFilter = fileFilter;
        this.codeChunker = codeChunker;
        this.rateLimiter = rateLimiter;
        this.vectorStore = vectorStore;
        this.indexingExecutor = indexingExecutor;
        this.maxFileBytes = maxFileBytes;
    }

    public Repository startIndexing(UUID repositoryId, UUID userId) {
        Repository repository = repositoryRepository
                .findByIdAndUserId(repositoryId, userId)
                .orElseThrow(() -> new NotFoundException("Repository not found"));

        deleteExistingVectors(repositoryId.toString());

        repository.setIndexStatus(IndexStatus.INDEXING);
        repository.setFilesTotal(0);
        repository.setFilesProcessed(0);
        repository.setChunkCount(0);
        repository.setIndexedAt(null);
        repository.setErrorMessage(null);

        Repository savedRepository = repositoryRepository.save(repository);

        indexingExecutor.execute(
                () -> indexInBackground(repositoryId, userId)
        );

        return savedRepository;
    }

    private void deleteExistingVectors(String repoId) {
        try {
            var filter = new FilterExpressionBuilder()
                    .eq(RagSettings.METADATA_REPO_ID, repoId)
                    .build();

            vectorStore.delete(filter);
        } catch (Exception exception) {
            log.warn(
                    "Could not delete existing vectors for repo {}: {}",
                    repoId,
                    exception.getMessage()
            );
        }
    }

    private void indexInBackground(UUID repositoryId, UUID userId) {
        try {
            Repository repository = repositoryRepository
                    .findByIdAndUserId(repositoryId, userId)
                    .orElseThrow(() -> new NotFoundException("Repository not found"));

            User user = userService.requiredById(userId);
            String accessToken = userService.decryptAccessToken(user);

            if (repository.getOwner() == null || repository.getName() == null) {
                throw new IllegalStateException(
                        "Repository owner or name is missing"
                );
            }

            String branch = repository.getDefaultBranch();
            if (branch == null || branch.isBlank()) {
                branch = "main";
            }

            rateLimiter.pause();

            Map<String, Object> treeResponse = githubApiClient.getRepoTree(
                    accessToken,
                    repository.getOwner(),
                    repository.getName(),
                    branch
            );

            List<Map<String, Object>> eligibleFiles =
                    findEligibleFiles(treeResponse);

            updateProgress(
                    repositoryId,
                    userId,
                    eligibleFiles.size(),
                    0,
                    0
            );

            List<Document> vectorBatch = new ArrayList<>();
            int filesProcessed = 0;
            int chunksCreated = 0;

            for (Map<String, Object> file : eligibleFiles) {
                String path = String.valueOf(file.get("path"));

                rateLimiter.pause();

                String content = githubApiClient.getFileContent(
                        accessToken,
                        repository.getOwner(),
                        repository.getName(),
                        path
                );

                if (content != null && !content.isBlank()) {
                    List<Document> chunks = codeChunker.chunkFile(
                            repositoryId.toString(),
                            path,
                            content
                    );

                    for (Document chunk : chunks) {
                        vectorBatch.add(chunk);
                        chunksCreated++;

                        if (vectorBatch.size() >= VECTOR_BATCH_SIZE) {
                            vectorStore.add(new ArrayList<>(vectorBatch));
                            vectorBatch.clear();
                        }
                    }
                }

                filesProcessed++;

                if (filesProcessed % PROGRESS_EVERY_N_FILES == 0
                        || filesProcessed == eligibleFiles.size()) {
                    updateProgress(
                            repositoryId,
                            userId,
                            eligibleFiles.size(),
                            filesProcessed,
                            chunksCreated
                    );
                }
            }

            if (!vectorBatch.isEmpty()) {
                vectorStore.add(vectorBatch);
            }

            updateCompleted(repositoryId, userId, chunksCreated);

        } catch (Exception exception) {
            log.error(
                    "Repository indexing failed for {}",
                    repositoryId,
                    exception
            );
            updateFailed(repositoryId, userId, exception.getMessage());
        }
    }

    private List<Map<String, Object>> findEligibleFiles(
            Map<String, Object> treeResponse
    ) {
        if (treeResponse == null) {
            throw new IllegalStateException(
                    "GitHub returned an empty repository tree"
            );
        }

        if (Boolean.TRUE.equals(treeResponse.get("truncated"))) {
            throw new IllegalStateException(
                    "The repository is too large for one GitHub tree response"
            );
        }

        Object treeObject = treeResponse.get("tree");
        if (!(treeObject instanceof List<?> treeEntries)) {
            throw new IllegalStateException(
                    "GitHub repository tree did not contain a file list"
            );
        }

        List<Map<String, Object>> eligibleFiles = new ArrayList<>();

        for (Object entryObject : treeEntries) {
            if (!(entryObject instanceof Map<?, ?> entry)) {
                continue;
            }

            if (!"blob".equals(entry.get("type"))) {
                continue;
            }

            Object pathObject = entry.get("path");
            if (pathObject == null) {
                continue;
            }

            String path = String.valueOf(pathObject);
            long sizeBytes = toLong(entry.get("size"), 0L);

            if (!fileFilter.isEligible(path, sizeBytes, maxFileBytes)) {
                continue;
            }

            Map<String, Object> file = new HashMap<>();
            file.put("path", path);
            file.put("size", sizeBytes);
            eligibleFiles.add(file);
        }

        return eligibleFiles;
    }

    private void updateProgress(
            UUID repositoryId,
            UUID userId,
            int filesTotal,
            int filesProcessed,
            int chunkCount
    ) {
        repositoryRepository.findByIdAndUserId(repositoryId, userId)
                .ifPresent(repository -> {
                    repository.setIndexStatus(IndexStatus.INDEXING);
                    repository.setFilesTotal(filesTotal);
                    repository.setFilesProcessed(filesProcessed);
                    repository.setChunkCount(chunkCount);
                    repository.setErrorMessage(null);
                    repositoryRepository.save(repository);
                });
    }

    private void updateCompleted(
            UUID repositoryId,
            UUID userId,
            int chunkCount
    ) {
        repositoryRepository.findByIdAndUserId(repositoryId, userId)
                .ifPresent(repository -> {
                    repository.setIndexStatus(IndexStatus.READY);
                    repository.setFilesProcessed(repository.getFilesTotal());
                    repository.setChunkCount(chunkCount);
                    repository.setIndexedAt(Instant.now());
                    repository.setErrorMessage(null);
                    repositoryRepository.save(repository);
                });
    }

    private void updateFailed(
            UUID repositoryId,
            UUID userId,
            String errorMessage
    ) {
        repositoryRepository.findByIdAndUserId(repositoryId, userId)
                .ifPresent(repository -> {
                    repository.setIndexStatus(IndexStatus.FAILED);
                    repository.setErrorMessage(
                            errorMessage == null || errorMessage.isBlank()
                                    ? "Repository indexing failed"
                                    : errorMessage
                    );
                    repositoryRepository.save(repository);
                });
    }

    private static long toLong(Object value, long defaultValue) {
        if (value instanceof Number number) {
            return number.longValue();
        }

        if (value instanceof String string) {
            try {
                return Long.parseLong(string);
            } catch (NumberFormatException ignored) {
                return defaultValue;
            }
        }

        return defaultValue;
    }
}