package devPilot.backend.config.security;

import org.springframework.security.oauth2.client.userinfo.DefaultOAuth2UserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Service;

import devPilot.backend.entity.User;
import devPilot.backend.repository.services.UserServices;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
public class GitHubOAuth2UserService
        implements OAuth2UserService<OAuth2UserRequest, OAuth2User> {

    private final UserServices userService;

    private final DefaultOAuth2UserService delegate =
            new DefaultOAuth2UserService();

    @Override
    public OAuth2User loadUser(OAuth2UserRequest userRequest)
            throws OAuth2AuthenticationException {

        // Fetch the user's profile from GitHub.
        OAuth2User githubUser = delegate.loadUser(userRequest);

        // Get the token issued by GitHub.
        String accessToken = userRequest
                .getAccessToken()
                .getTokenValue();

        // Convert granted permissions into a space-separated string.
        String scopes = userRequest.getAccessToken().getScopes() != null
                ? String.join(" ", userRequest.getAccessToken().getScopes())
                : "";

        // Create or update the user in our database.
        User user = userService.upsertFromGitHub(
                githubUser.getAttributes(),
                accessToken,
                scopes
        );

        // Return our application's representation of the logged-in user.
        return new AppUserPrincipal(
                user,
                githubUser.getAttributes(),
                githubUser.getAuthorities()
        );
    }
}
