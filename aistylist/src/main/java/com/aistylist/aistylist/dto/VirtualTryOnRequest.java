package com.aistylist.aistylist.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class VirtualTryOnRequest {
    private String stylePreference = "photorealistic";
    private String background = "neutral studio background";
}