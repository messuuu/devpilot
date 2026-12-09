package devPilot.backend.repository.services;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.encrypt.Encryptors;
import org.springframework.security.crypto.encrypt.TextEncryptor;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;

import devPilot.backend.config.security.AppUserPrincipal;
import devPilot.backend.entity.User;
import devPilot.backend.repository.UserRepository;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

class UserServicesTest {

    private final UserRepository repository = mock(UserRepository.class);
    private final TextEncryptor encryptor =
            Encryptors.text("test-only-password", "00112233445566778899aabbccddeeff");
    private final UserServices service = new UserServices(repository, encryptor);

    @Test
    void createsUserWithEncryptedTokenAndFallbackDisplayName() {
        when(repository.findByGithubId(123L)).thenReturn(Optional.empty());
        when(repository.save(any(User.class))).thenAnswer(invocation -> {
            User user = invocation.getArgument(0);
            user.setId(UUID.randomUUID());
            return user;
        });
        Map<String, Object> profile = new HashMap<>();
        profile.put("id", 123);
        profile.put("login", "sourav");
        profile.put("name", null);

        User user = service.upsertFromGitHub(profile, "example-test-token", "read:user");

        assertNotNull(user.getId());
        assertEquals("sourav", user.getDisplayName());
        assertEquals(123L, user.getGithubId());
        assertNotEquals("example-test-token", user.getAccessToken());
        assertEquals("example-test-token", service.decryptAccessToken(user));
        assertEquals("read:user", user.getTokenScopes());
    }

    @Test
    void updatesByGithubIdAndPreservesLocalIdentityAndCreationTime() {
        UUID localId = UUID.randomUUID();
        Instant createdAt = Instant.parse("2026-01-01T00:00:00Z");
        User existing = User.builder().id(localId).githubId(123L)
                .githubUsername("old-name").createdAt(createdAt).build();
        when(repository.findByGithubId(123L)).thenReturn(Optional.of(existing));
        when(repository.save(existing)).thenReturn(existing);

        User updated = service.upsertFromGitHub(
                Map.of("id", "123", "login", "new-name", "name", "New Name"),
                "replacement-test-token", null);

        assertSame(existing, updated);
        assertEquals(localId, updated.getId());
        assertEquals(createdAt, updated.getCreatedAt());
        assertEquals("new-name", updated.getGithubUsername());
        assertEquals("New Name", updated.getDisplayName());
        assertEquals("", updated.getTokenScopes());
        assertEquals("replacement-test-token", service.decryptAccessToken(updated));
        verify(repository).save(existing);
    }

    @Test
    void rejectsMissingGithubIdBeforeAccessingDatabase() {
        assertThrows(OAuth2AuthenticationException.class, () ->
                service.upsertFromGitHub(Map.of("login", "sourav"), "test-token", ""));
        verifyNoInteractions(repository);
    }

    @Test
    void principalPreservesAuthoritiesAndAcceptsNullProfileAttributes() {
        UUID id = UUID.randomUUID();
        User user = User.builder().id(id).accessToken("private-test-value").build();
        Map<String, Object> profile = new HashMap<>();
        profile.put("login", "sourav");
        profile.put("name", null);
        var authorities = List.of(new SimpleGrantedAuthority("SCOPE_read:user"));

        AppUserPrincipal principal = new AppUserPrincipal(user, profile, authorities);
        profile.put("login", "changed-after-construction");

        assertEquals(id.toString(), principal.getName());
        assertEquals(id, principal.getUserId());
        assertEquals(authorities, principal.getAuthorities());
        assertNull(principal.getAttributes().get("name"));
        assertEquals("sourav", principal.getAttributes().get("login"));
        assertFalse(principal.getAttributes().containsValue("private-test-value"));
    }
}
