package com.aistylist.aistylist.controllers;

import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import com.aistylist.aistylist.services.GeminiService;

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

}
