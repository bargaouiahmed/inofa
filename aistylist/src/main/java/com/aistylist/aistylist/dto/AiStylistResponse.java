package com.aistylist.aistylist.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class AiStylistResponse {
    private String image_b64;
    private String report;
    
}
