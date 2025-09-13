import { Component, signal } from '@angular/core';
import { Authservice } from '../../services/authservice';

@Component({
  selector: 'app-register-form',
  imports: [],
  templateUrl: './register-form.html',
  styleUrl: './register-form.css'
})
export class RegisterForm {
  success = signal<boolean>(false); 
  error = signal<string | null>(null);
  loading = signal<boolean>(false);

  
  constructor(private authService:Authservice){this.authService = authService}
  async onRegister(username:string, email:string, password:string){
  try{
    const response = await this.authService.register({username, email, password});
    this.success.set(true);
    this.error.set(null);
    this.loading.set(false);
    console.log("Registration successful:", response);
  }catch(error){
    this.success.set(false);
    this.loading.set(false);
    this.error.set("Registration failed. Please try again.");
    console.error("Registration failed:", error);
  }
}

}
