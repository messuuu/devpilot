package devPilot.backend.repository.services.ai;

public final class RagSettings {

    /** Maximum number of code chunks to fetch from the vector database per question. */
    public static final int TOP_K_CHUNKS = 8;

    /** Maximum time in milliseconds to keep an SSE stream open while the model responds. */
    public static final long STREAM_TIMEOUT_MS = 180_000L;

    /** Metadata key stored on each embedded document; must match CodeChunker's key. */
    public static final String METADATA_REPO_ID = "repoId";

    private RagSettings() {
        // Utility class; do not instantiate.
    }
}