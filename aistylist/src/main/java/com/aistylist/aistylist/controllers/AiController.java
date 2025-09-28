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
import com.aistylist.aistylist.dto.VirtualTryOnRequest;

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
    public String virtualTryOn(@RequestBody VirtualTryOnRequest request) {
        return geminiService.virtualTryOnByGemini(request);
    }

}
