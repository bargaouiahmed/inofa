package com.aistylist.aistylist.config;

import java.io.IOException;

import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import com.aistylist.aistylist.dto.TokenPair;
import com.aistylist.aistylist.services.JwtService;
import com.aistylist.aistylist.services.special.CustomHttpServletRequestService;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;

@Component
@RequiredArgsConstructor
public class JwtFilter extends OncePerRequestFilter {
    private final JwtService jwtService;
    private final UserDetailsService userDetailsService;
    private final CustomHttpServletRequestService customHttpServletRequestService;



    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)throws ServletException, IOException
    {
        String requestPath = request.getRequestURI();
        
        // Skip JWT validation for public endpoints
        if (requestPath.startsWith("/api/auth/") || requestPath.startsWith("/virtual/test/")) {
            filterChain.doFilter(request, response);
            return;
        }
        
        TokenPair tokenPair = customHttpServletRequestService.extractTokenPairFromRequestCookie(request);
        if (tokenPair != null && tokenPair.getAccessToken() != null && !tokenPair.getAccessToken().trim().isEmpty()) {
            try {
                String email = jwtService.extractUsernameFromToken(tokenPair.getAccessToken());
                
                // Check if user is not already authenticated
                if (email != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                    UserDetails userDetails = userDetailsService.loadUserByUsername(email);
                    
                    if (userDetails != null && jwtService.isValidToken(tokenPair.getAccessToken(), userDetails)) {
                        // Create authentication token
                        UsernamePasswordAuthenticationToken authToken = 
                            new UsernamePasswordAuthenticationToken(
                                userDetails, 
                                null, 
                                userDetails.getAuthorities()
                            );
                        
                        // Set authentication details
                        authToken.setDetails(new WebAuthenticationDetailsSource().buildDetails(request));
                        
                        // Set authentication in SecurityContext
                        SecurityContextHolder.getContext().setAuthentication(authToken);
                    }
                }
            } catch (Exception e) {
                // Log the error but don't break the filter chain
                System.err.println("JWT Authentication error: " + e.getMessage());
            }
        }
        
        // Continue with the filter chain regardless of authentication status
        filterChain.doFilter(request, response);
    }
    
}
