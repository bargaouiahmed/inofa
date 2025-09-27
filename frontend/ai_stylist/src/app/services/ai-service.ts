import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../environments/environment';

export interface ColorsCoherenceRequest {
  colors: string[];
}

@Injectable({
  providedIn: 'root'
})
export class AiService {
  private http: HttpClient; 
  private baseUrl: string;
  
  constructor(http: HttpClient) {
    this.http = http;
    this.baseUrl = `${environment.apiBaseUrl}/ai/`;
  }

  async rateOutfit(formData: FormData) {
    try {
      const response = await firstValueFrom(this.http.post(this.baseUrl + "rate-outfit", formData));
      console.log("Rate outfit response:", response);
      return response;
    } catch (error) {
      console.error("Error rating outfit:", error);
      throw error;
    }
  }

  async rateColorCoherence(request: ColorsCoherenceRequest) {
    try {
      const response = await firstValueFrom(
        this.http.post(this.baseUrl + "rate-color-coherence", request, {
          headers: {
            'Content-Type': 'application/json'
          },
          responseType: 'text' // Backend returns string
        })
      );
      console.log("Rate color coherence response:", response);
      return response;
    } catch (error) {
      console.error("Error rating color coherence:", error);
      throw error;
    }
  }

  async virtualTryOn(
    humanImage: File,
    topImage?: File,
    bottomImage?: File,
    shoesImage?: File,
    accessoriesImage?: File,
    outerwearImage?: File,
    stylePreference: string = 'photorealistic',
    background: string = 'neutral studio background'
  ) {
    try {
      const formData = new FormData();
      
      // Add required human image
      formData.append('human_image', humanImage);
      
      // Add optional clothing images
      if (topImage) formData.append('top_image', topImage);
      if (bottomImage) formData.append('bottom_image', bottomImage);
      if (shoesImage) formData.append('shoes_image', shoesImage);
      if (accessoriesImage) formData.append('accessories_image', accessoriesImage);
      if (outerwearImage) formData.append('outerwear_image', outerwearImage);
      
      // Add form parameters
      formData.append('style_preference', stylePreference);
      formData.append('background', background);

      const response = await firstValueFrom(
        this.http.post(this.baseUrl + "virtual-try-on", formData, {
          responseType: 'text' // Backend returns base64 string
        })
      );
      
      console.log("Virtual try-on response received");
      return response;
    } catch (error) {
      console.error("Error with virtual try-on:", error);
      throw error;
    }
  }
}
