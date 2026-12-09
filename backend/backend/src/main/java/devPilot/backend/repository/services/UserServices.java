package devPilot.backend.repository.services;

import java.util.UUID;
import java.util.Map;

import org.springframework.security.crypto.encrypt.TextEncryptor;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import devPilot.backend.entity.User;
import devPilot.backend.repository.UserRepository;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class UserServices {

    private final UserRepository userRepository;
    private final TextEncryptor tokenEncryptor;

    @Transactional
    public User upsertFromGitHub(
            Map<String, Object> attributes,
            String accessToken,
            String scopes) {

        Long githubId;
        try {
            githubId = Long.valueOf(String.valueOf(attributes.get("id")));
            if (githubId <= 0) {
                throw new NumberFormatException();
            }
        } catch (NumberFormatException ex) {
            throw new OAuth2AuthenticationException(
                    new OAuth2Error("invalid_user_info"),
                    "GitHub did not return a valid user ID");
        }

        String username = (String) attributes.get("login");
        if (username == null || username.isBlank()) {
            throw new OAuth2AuthenticationException(
                    new OAuth2Error("invalid_user_info"),
                    "GitHub did not return a username");
        }
        if (accessToken == null || accessToken.isBlank()) {
            throw new OAuth2AuthenticationException(
                    new OAuth2Error("invalid_token"),
                    "GitHub did not return an access token");
        }

        User user = userRepository.findByGithubId(githubId)
                .orElseGet(User::new);

        String displayName = (String) attributes.get("name");
        user.setGithubId(githubId);
        user.setGithubUsername(username);
        user.setDisplayName(displayName == null || displayName.isBlank()
                ? username : displayName);
        user.setAvatarUrl((String) attributes.get("avatar_url"));
        user.setAccessToken(tokenEncryptor.encrypt(accessToken));
        user.setTokenScopes(scopes == null ? "" : scopes);

        return userRepository.save(user);
    }

    @Transactional(readOnly = true)
    public User requiredById(UUID id) {
        return userRepository.findById(id)
                .orElseThrow(
                        () -> new IllegalArgumentException("User not found")
                );
    }

    public String decryptAccessToken(User user) {
        return tokenEncryptor.decrypt(user.getAccessToken());
    }
}
