package com.aistylist.aistylist.services;

import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;
import com.aistylist.aistylist.dto.ColorsCoherenceRequest;
import lombok.AllArgsConstructor;

@Service
@AllArgsConstructor
public class GeminiService {

    private final RestTemplate restTemplate;

    public String rateOutfitByGemini(MultipartFile image) {
        try {
            // Create headers for multipart/form-data
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);

            // Create multipart body
            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            body.add("image", image.getResource());

            HttpEntity<MultiValueMap<String, Object>> requestEntity = 
                new HttpEntity<>(body, headers);

            // Make the POST request with proper URL scheme
            String response = restTemplate.postForObject(
                "http://localhost:8000/gemini/rate-outfit", 
                requestEntity, 
                String.class
            );

            return response;
        } catch (Exception e) {
            throw new RuntimeException("Failed to rate outfit: " + e.getMessage());
        }
    }
    public String rateColorCoherenceByGemini(ColorsCoherenceRequest request){
        try {
            // Create headers for application/json
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            HttpEntity<ColorsCoherenceRequest> requestEntity = 
                new HttpEntity<>(request, headers);

            // Make the POST request with proper URL scheme
            String response = restTemplate.postForObject(
                "http://localhost:8000/gemini/rate-color-coherence", 
                requestEntity, 
                String.class

            );
            return response;
        } catch (Exception e) {
            throw new RuntimeException("Failed to rate color coherence: " + e.getMessage());
        }
    }

    public String virtualTryOnByGemini(
            MultipartFile humanImage,
            MultipartFile topImage,
            MultipartFile bottomImage, 
            MultipartFile shoesImage,
            MultipartFile accessoriesImage,
            MultipartFile outerwearImage,
            String stylePreference,
            String background) {
        try {
            // Create headers for multipart/form-data
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);

            // Create multipart body
            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            
            // Add required human image
            body.add("human_image", humanImage.getResource());
            
            // Add optional clothing images
            if (topImage != null && !topImage.isEmpty()) {
                body.add("top_image", topImage.getResource());
            }
            if (bottomImage != null && !bottomImage.isEmpty()) {
                body.add("bottom_image", bottomImage.getResource());
            }
            if (shoesImage != null && !shoesImage.isEmpty()) {
                body.add("shoes_image", shoesImage.getResource());
            }
            if (accessoriesImage != null && !accessoriesImage.isEmpty()) {
                body.add("accessories_image", accessoriesImage.getResource());
            }
            if (outerwearImage != null && !outerwearImage.isEmpty()) {
                body.add("outerwear_image", outerwearImage.getResource());
            }
            
            // Add form parameters
            body.add("style_preference", stylePreference != null ? stylePreference : "photorealistic");
            body.add("background", background != null ? background : "neutral studio background");

            HttpEntity<MultiValueMap<String, Object>> requestEntity = 
                new HttpEntity<>(body, headers);

            // Make the POST request to FastAPI
            String response = restTemplate.postForObject(
                "http://localhost:8000/gemini/virtual-try-on", 
                requestEntity, 
                String.class
            );

            return response;
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate virtual try-on: " + e.getMessage());
        }
    }
}