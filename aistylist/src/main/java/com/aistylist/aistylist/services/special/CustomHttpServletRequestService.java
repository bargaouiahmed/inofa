package com.aistylist.aistylist.services.special;

import org.springframework.stereotype.Service;

import com.aistylist.aistylist.dto.TokenPair;
import com.aistylist.aistylist.jpa.models.UserJpa;
import com.aistylist.aistylist.jpa.repoes.UserJpaRepo;
import com.aistylist.aistylist.services.JwtService;

import jakarta.servlet.http.HttpServletRequest;
import lombok.AllArgsConstructor;

@Service
@AllArgsConstructor
public class CustomHttpServletRequestService {
    private final UserJpaRepo userJpaRepo;
    private final JwtService jwtService;


    public TokenPair extractTokenPairFromRequestCookie(HttpServletRequest request){
        var cookies = request.getCookies();
        if(cookies == null) {
            return null;
        }
        TokenPair tokenPair = new TokenPair();
        for (var cookie : cookies) {
            if (cookie.getName().equals("refreshToken")) {
                tokenPair.setRefreshToken(cookie.getValue());
            } else if (cookie.getName().equals("accessToken")) {
                tokenPair.setAccessToken(cookie.getValue());
            }
        }

        return tokenPair;

    }
    public String extractAccessTokenFromRequest(HttpServletRequest request){
        TokenPair tokenPair = extractTokenPairFromRequestCookie(request);
        if (tokenPair == null) {
            return null;
        }
        return tokenPair.getAccessToken();
    }
    public String extractRefreshTokenFromRequest(HttpServletRequest request){
        TokenPair tokenPair = extractTokenPairFromRequestCookie(request);
        if (tokenPair == null) {
            return null;
        }
        return tokenPair.getRefreshToken();
    }

    public UserJpa getCurrentlyLoggedInUser(HttpServletRequest request){
        TokenPair tokenPair = extractTokenPairFromRequestCookie(request);
        if (tokenPair == null) {
            return null;
        }
        String email = jwtService.extractUsernameFromToken(tokenPair.getAccessToken());
        return userJpaRepo.findByEmail(email).orElse(null);

    }
    

}
