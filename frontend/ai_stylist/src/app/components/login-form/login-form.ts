import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Authservice } from '../../services/authservice';

@Component({
  selector: 'app-login-form',
  standalone: true,
  templateUrl: './login-form.html',
  styleUrl: './login-form.css'
})
export class LoginForm {
  success = signal<boolean>(false); 
  error = signal<string | null>(null);
  loading = signal<boolean>(false);
  
  constructor(private authService: Authservice, private router: Router) {
    this.authService = authService;
  }

  async onLogin(email: string, password: string) {
    console.log("onLogin called with:", email, password);
    this.loading.set(true);
    this.error.set(null);
    
    try {
      const response = await this.authService.login({email, password});
      this.success.set(true);
      this.error.set(null);
      this.loading.set(false);
      console.log("Login successful:", response);
      
      // Redirect to homepage on successful login
      this.router.navigate(['/home']);
      
    } catch (error: any) {
      console.error("Login failed:", error);
      this.success.set(false);
      this.loading.set(false);
      
      // Display the specific error message from backend
      const errorMessage = error.message || "Login failed. Please try again.";
      this.error.set(errorMessage);
    }
  }
}