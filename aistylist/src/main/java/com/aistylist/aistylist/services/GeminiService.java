package com.aistylist.aistylist.services;

import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import com.aistylist.aistylist.dto.AiStylistRequest;
import com.aistylist.aistylist.dto.AiStylistResponse;
import com.aistylist.aistylist.dto.ColorsCoherenceRequest;
import com.aistylist.aistylist.dto.VirtualTryOnRequest;

import lombok.AllArgsConstructor;
import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;

@Service
@RequiredArgsConstructor
public class GeminiService {
    @Autowired
    private final RestTemplate restTemplate;
    @Value("${python.api.url.development}") //change this line to .production and it'll automatically switch to production url when deployed
    private String pythonApiUrl;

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

            // Use pythonApiUrl for the request
            String response = restTemplate.postForObject(
                pythonApiUrl + "/gemini/rate-outfit", 
                requestEntity, 
                String.class
            );

            return response;
        } catch (Exception e) {
            throw new RuntimeException("Failed to rate outfit: " + e.getMessage());
        }
    }

    public String rateColorCoherenceByGemini(ColorsCoherenceRequest request) {
        try {
            // Create headers for application/json
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            HttpEntity<ColorsCoherenceRequest> requestEntity = 
                new HttpEntity<>(request, headers);

            // Use pythonApiUrl for the request
            String response = restTemplate.postForObject(
                pythonApiUrl + "/gemini/rate-color-coherence", 
                requestEntity, 
                String.class
            );

            return response;
        } catch (Exception e) {
            throw new RuntimeException("Failed to rate color coherence: " + e.getMessage());
        }
    }

/*This receives a request containing two byte strings representing two images and proxies them to the python api
for it to call the vertex virtual try on api and return the results as dict {"try_on_image":BYTE_STRING} */
    public String virtualTryOnByGemini(VirtualTryOnRequest request) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            HttpEntity<VirtualTryOnRequest> requestEntity = new HttpEntity<>(request, headers);

            // Use pythonApiUrl for the request
            String response = restTemplate.postForObject(
                pythonApiUrl + "/gemini/virtual-try-on",
                requestEntity,
                String.class
            );

            return response;
        } catch (Exception e) {
            throw new RuntimeException("Failed to perform virtual try-on: " + e.getMessage());
        }
    }

    public AiStylistResponse aiStylistByGemini(AiStylistRequest request){
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            HttpEntity<AiStylistRequest> requestEntity = new HttpEntity<>(request, headers);

            // Use pythonApiUrl for the request
            AiStylistResponse response = restTemplate.postForObject(
                pythonApiUrl + "/gemini/ai-stylist",
                requestEntity,
                AiStylistResponse.class
            );

            return response;
        } catch (Exception e) {
            throw new RuntimeException("Failed to perform AI stylist operation: " + e.getMessage());
        }

    } 
}