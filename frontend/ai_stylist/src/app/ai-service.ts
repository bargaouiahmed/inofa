import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
@Injectable({
  providedIn: 'root'
})
export class AiService {
  private http:HttpClient; 
  private baseUrl:string;
  constructor(http:HttpClient){
    this.http = http;
    this.baseUrl = "http://localhost:8080/api/ai/";
  }



  async rateOutfit(formData:FormData){
    try{
      const response = await firstValueFrom(this.http.post(this.baseUrl + "rate-outfit", formData));
      console.log("Rate outfit response:", response);
      return response;
    } catch (error) {
      console.error("Error rating outfit:", error);
      throw error;
    }
  }

  
}
