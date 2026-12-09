
package devPilot.backend.config.security;

import java.io.Serializable;
import java.util.Collection;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;

import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.oauth2.core.user.OAuth2User;

import devPilot.backend.entity.User;

public final class AppUserPrincipal implements OAuth2User, Serializable {

    private static final long serialVersionUID = 1L;

    // Keep the database ID, rather than the entity containing the access token.
    private final UUID userId;
    private final Map<String, Object> attributes;
    private final List<GrantedAuthority> authorities;

    public AppUserPrincipal(
            User user,
            Map<String, Object> attributes,
            Collection<? extends GrantedAuthority> authorities) {
        this.userId = Objects.requireNonNull(user.getId(), "User must be saved first");
        // GitHub profile attributes may legitimately contain null values.
        this.attributes = Collections.unmodifiableMap(new HashMap<>(attributes));
        this.authorities = List.copyOf(authorities);
    }

    public UUID getUserId() {
        return userId;
    }

    @Override
    public String getName() {
        return userId.toString();
    }

    @Override
    public Map<String, Object> getAttributes() {
        return attributes;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return authorities;
    }
}
