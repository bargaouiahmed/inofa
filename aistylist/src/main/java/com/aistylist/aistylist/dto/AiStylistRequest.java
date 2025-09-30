package com.aistylist.aistylist.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class AiStylistRequest {

    private String image_b64;
    private String occasion;
    
}
