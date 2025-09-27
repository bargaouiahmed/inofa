package com.aistylist.aistylist.controllers;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.bind.annotation.RequestBody;
import com.aistylist.aistylist.services.GeminiService;
import com.aistylist.aistylist.dto.ColorsCoherenceRequest;
import lombok.AllArgsConstructor;

@RestController
@RequestMapping("/api/ai")
@AllArgsConstructor
public class AiController {
    private final GeminiService geminiService;


    @PostMapping("/rate-outfit")
    public String rateOutfit(MultipartFile image) {
        return geminiService.rateOutfitByGemini(image);
    }

    @PostMapping("/rate-color-coherence")
    public String rateColorCoherence(@RequestBody ColorsCoherenceRequest request) {
        return geminiService.rateColorCoherenceByGemini(request);
    }

    @PostMapping("/virtual-try-on")
    public String virtualTryOn(
            @RequestParam("human_image") MultipartFile humanImage,
            @RequestParam(value = "top_image", required = false) MultipartFile topImage,
            @RequestParam(value = "bottom_image", required = false) MultipartFile bottomImage,
            @RequestParam(value = "shoes_image", required = false) MultipartFile shoesImage,
            @RequestParam(value = "accessories_image", required = false) MultipartFile accessoriesImage,
            @RequestParam(value = "outerwear_image", required = false) MultipartFile outerwearImage,
            @RequestParam(value = "style_preference", defaultValue = "photorealistic") String stylePreference,
            @RequestParam(value = "background", defaultValue = "neutral studio background") String background
    ) {
        return geminiService.virtualTryOnByGemini(
            humanImage, topImage, bottomImage, shoesImage, 
            accessoriesImage, outerwearImage, stylePreference, background
        );
    }

}
