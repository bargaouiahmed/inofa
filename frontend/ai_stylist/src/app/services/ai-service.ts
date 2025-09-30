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

  /**
   * New virtualTryOn method
   * @param humanImageBase64 Base64 string of the human image
   * @param productImageBase64 Base64 string of the product image
   * @returns Promise<string> - base64 string of the generated try-on image
   */
  async virtualTryOn(humanImageBase64: string, productImageBase64: string): Promise<string> {
    try {
      const payload = {
        human_byte_string: humanImageBase64,
        product_byte_string: productImageBase64
      };
      const response = await firstValueFrom(
        this.http.post(this.baseUrl + "virtual-try-on", payload, {
          headers: {
            'Content-Type': 'application/json'
          },
          responseType: "text"  // Backend returns base64 string
        })
      );
      console.log("Virtual try-on response:", response);
      return response as string;
    } catch (error) {
      console.error("Error during virtual try-on:", error);
      throw error;
    }
  }



  


  async aiStylist(imageBase64:string, occasion:string){
    try{
      const response = await firstValueFrom(
        this.http.post(this.baseUrl+"ai-stylist", {image_b64:imageBase64, occasion:occasion},{
          headers:{
            'Content-Type':'application/json'
          },
          responseType:'json'
        })
      );
      console.log("AI Stylist response:", response)
      return response as {image_b64:string, report:string};
    }catch(error){
      console.error("Error during AI Stylist:", error)
      throw(error)
    }
    
  }
}
