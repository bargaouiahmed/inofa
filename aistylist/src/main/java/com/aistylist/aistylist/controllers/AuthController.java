package com.aistylist.aistylist.controllers;

import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.aistylist.aistylist.dto.CookiesTokenPair;
import com.aistylist.aistylist.dto.ResetPasswordRequest;
import com.aistylist.aistylist.dto.SignUpRequest;
import com.aistylist.aistylist.jpa.models.UserJpa;
import com.aistylist.aistylist.services.AuthService;
import com.aistylist.aistylist.services.special.CustomHttpServletRequestService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.AllArgsConstructor;

@RestController
@RequestMapping("/api/auth")
@AllArgsConstructor
public class AuthController {
    private final AuthService authService;
    private final CustomHttpServletRequestService customHttpServletRequestService;



    @PostMapping("/signup")
    public ResponseEntity<?> signUp(@RequestBody SignUpRequest request ){
        try{
            String email = request.getEmail();
            String password = request.getPassword();
            String username = request.getUsername();
            UserJpa user = authService.registerUser(email, password, username);
            return ResponseEntity.ok(user);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
    
    @PostMapping("/signin")
    public ResponseEntity<?> signIn(@RequestBody SignUpRequest request, HttpServletResponse response) {
        String email = request.getEmail();
        String password = request.getPassword();
        try {
            CookiesTokenPair tokenPair = authService.signIn(email, password);
            // Set both cookies properly in the response
            response.addHeader("Set-Cookie", tokenPair.getAccessTokenCookie().toString());
            response.addHeader("Set-Cookie", tokenPair.getRefreshTokenCookie().toString());
            return ResponseEntity.ok().body(tokenPair);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }


    @GetMapping("/refresh")
    public ResponseEntity<?> refreshAccessToken(HttpServletRequest request){
        try{
            String refreshToken = customHttpServletRequestService.extractRefreshTokenFromRequest(request);
            if(refreshToken == null){
                return ResponseEntity.status(401).body("Refresh token is missing");
            }
            return ResponseEntity.ok().header("Set-Cookie", authService.refreshAccessToken(refreshToken).toString()).build();
        } catch (Exception e) {
            return ResponseEntity.status(401).body(e.getMessage());
        }
    }
    @GetMapping("/me")
    public ResponseEntity<?> getCurrentlyLoggedInUser(HttpServletRequest request){
        try{
            UserJpa user = customHttpServletRequestService.getCurrentlyLoggedInUser(request);
            if(user == null){
                return ResponseEntity.status(401).body("No user is currently logged in");
            }
            return ResponseEntity.ok(user);
        } catch (Exception e) {
            return ResponseEntity.status(401).body(e.getMessage());
        }
    }

    @GetMapping("/validate")
    public ResponseEntity<?> validateUser(@RequestParam String code, @RequestParam String email){
        try{
            if(authService.validateUser(email, code)){ // Fixed parameter order
                return ResponseEntity.ok("User validated successfully");
            }
            else
                return ResponseEntity.badRequest().body("Invalid code or email");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }

    @GetMapping("/send-reset-password-code")
    public ResponseEntity<?> sendResetPasswordCode(@RequestParam String email){
        try{
            authService.sendPasswordResetCode(email);
            return ResponseEntity.ok("Reset password code sent successfully");
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }






    @PostMapping("/reset-password")
    public ResponseEntity<?> resetPassword(@RequestBody ResetPasswordRequest request){
        String email = request.getEmail();
        String code = request.getCode();
        String newPassword = request.getNewPassword();
        try{
            if(authService.resetPassword(email, code, newPassword)){
                return ResponseEntity.ok("Password reset successfully");
            }
            else{
                return ResponseEntity.badRequest().body("Invalid code or email");
            }
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
    


        @GetMapping("/verify-token")
        public ResponseEntity<?> verifyToken(HttpServletRequest request){
            try{
                String accessToken = customHttpServletRequestService.extractAccessTokenFromRequest(request);
                if(accessToken == null){
                    return ResponseEntity.status(401).body("Access token is missing");
                }
                if(authService.verifyLogin(accessToken)){
                    return ResponseEntity.ok("Token is valid");
                }else{
                    return ResponseEntity.status(401).body("Token is invalid");
                }
            } catch (Exception e) {
                return ResponseEntity.status(401).body(e.getMessage());
            }
        }

        @PostMapping("/logout")
        public ResponseEntity<?> logout(HttpServletResponse response){
            try{
                // Clear the httpOnly cookies by setting them to expire immediately
                ResponseCookie expiredAccessCookie = ResponseCookie.from("accessToken", "")
                    .httpOnly(true)
                    .secure(false)  // Set to false for local development
                    .path("/")
                    .maxAge(0)  // Expire immediately
                    .sameSite("Lax")
                    .build();
                
                ResponseCookie expiredRefreshCookie = ResponseCookie.from("refreshToken", "")
                    .httpOnly(true)
                    .secure(false)  // Set to false for local development
                    .path("/")
                    .maxAge(0)  // Expire immediately
                    .sameSite("Lax")
                    .build();
                
                // Set the expired cookies in the response
                response.addHeader("Set-Cookie", expiredAccessCookie.toString());
                response.addHeader("Set-Cookie", expiredRefreshCookie.toString());
                
                return ResponseEntity.ok("Logged out successfully");
            } catch (Exception e) {
                return ResponseEntity.status(500).body("Logout failed: " + e.getMessage());
            }
        }

        @PostMapping("/verify-reset-code")
        public ResponseEntity<?> verifyResetCode(@RequestBody ResetPasswordRequest request){
            String email = request.getEmail();
            String code = request.getCode();
            try{
                if(authService.verifyResetCodeForEmail(email, code)){
                    return ResponseEntity.ok("Reset code is valid");
                }else{
                    return ResponseEntity.badRequest().body("Invalid reset code or email");
                }
            } catch (Exception e) {
                return ResponseEntity.badRequest().body(e.getMessage());
            }

}
}