import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { first, firstValueFrom } from 'rxjs';

interface SignUpRequest{
  username:string,
  email:string,
  password:string
}
interface SignInRequest{
  email:string,
  password:string
}

@Injectable({
  providedIn: 'root'
})
export class Authservice {
  private baseUrl:string;
  constructor(private http: HttpClient){
    this.http = http;
    this.baseUrl = "http://localhost:8080/api/auth/";
  }




  async register(user:SignUpRequest){
    try{
      const response = await firstValueFrom(this.http.post(this.baseUrl + "signup", user));
      console.log("Registration response:", response);
      return response;
    }catch(error: any){
      console.error("Error during registration:", error);
      // Extract error message from backend response
      if (error.error && typeof error.error === 'string') {
        throw new Error(error.error);
      }
      throw new Error("Registration failed. Please try again.");
    }
  }
  
  async login(user:SignInRequest){
    console.log("Login method called with:", user);
    try{
      const response = await firstValueFrom(this.http.post(this.baseUrl + "signin", user));
      console.log("Login response:", response);
      return response;
    }catch(error: any){
      console.error("Error during login:", error);
      // Extract specific error message from backend
      if (error.error && typeof error.error === 'string') {
        throw new Error(error.error);
      }
      throw new Error("Login failed. Please try again.");
    }
  }


async activateAccount(code:string, email:string){
  try{
    const response = await firstValueFrom(
      this.http.get(this.baseUrl + `validate?code=${code}&email=${email}`, {
        responseType: 'text'
      })
    );
    console.log("Account activation response:", response);
    return response;
  }
  catch(error: any){
    console.error("Error during account activation:", error);
    // Extract error message from backend response
    if (error.error && typeof error.error === 'string') {
      throw new Error(error.error);
    }
    throw new Error("Account activation failed. Please try again.");
  }
}
async requestPasswordReset(email:string){
  try{
    const response = await firstValueFrom(this.http.get(this.baseUrl + `send-reset-password-code?email=${email}`, { responseType: 'text' }));
    console.log("Password reset request response:", response);
    return response;
  }
  catch(error: any){
    console.error("Error during password reset request:", error);
    // Extract error message from backend response
    if (error.error && typeof error.error === 'string') {
      throw new Error(error.error);
    }
    throw new Error("Password reset request failed. Please try again.");
  }
}

async verifyResetCode(email:string, code:string){
  try{
    const response = await firstValueFrom(this.http.post(this.baseUrl + "verify-reset-code", {email, code}, { responseType: 'text' }));
    console.log("Verify reset code response:", response);
    return response;
  }
  catch(e:any){
    console.error("Error during reset code verification:", e);
    // Extract error message from backend response
    if (e.error && typeof e.error === 'string') {
      throw new Error(e.error);
    }
    throw new Error("Reset code verification failed. Please try again."); 

  }
}


async resetPassword(email:string, code:string, newPassword:string){
  try{
    const response = await firstValueFrom(this.http.post(this.baseUrl+"reset-password", {email, code, newPassword}, { responseType: 'text' }));
    console.log("Password reset response:", response);
    return response;
  }
  catch(e:any){
    console.error("Error during password reset:", e);
    // Extract error message from backend response
    if (e.error && typeof e.error === 'string') {
      throw new Error(e.error);
    }
    throw new Error("Password reset failed. Please try again."); 
  }
}
}
