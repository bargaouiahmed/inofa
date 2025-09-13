import { Component, signal } from '@angular/core';
import { Authservice } from '../../services/authservice';

@Component({
  selector: 'app-activate-account',
  imports: [],
  templateUrl: './activate-account.html',
  styleUrl: './activate-account.css'
})
export class ActivateAccount {
  success = signal<boolean>(false);
  loading = signal<boolean>(true);
  error = signal<string | null>(null);

  constructor(private authService: Authservice) {
    const code = this.getCodeFromParams();
    const email = this.getEmailFromParams();
    
    if (code && email) {
      console.log("Activation code:", code, "Email:", email);
      this.activateAccount(code, email);
    } else {
      console.error("Activation code or email missing in URL parameters.");
      this.loading.set(false);
      this.error.set("Activation code or email missing in URL parameters.");
    }
  }
  getCodeFromParams(): string | null {
    const params = new URLSearchParams(window.location.search);
    return params.get('code');
  }
  getEmailFromParams(): string | null {
    const params = new URLSearchParams(window.location.search);
    return params.get('email');
  }

  async activateAccount(code: string, email: string) {
    if (!code || !email) {
      console.error("Activation code or email is missing.");
      this.loading.set(false);
      this.error.set("Activation code or email is missing.");
      return;
    }
    
    try {
      const response = await this.authService.activateAccount(code, email);
      console.log("Account activated successfully:", response);
      this.success.set(true);
      this.loading.set(false);
    } catch (error) {
      console.error("Account activation failed:", error);
      this.success.set(false);
      this.loading.set(false);
      this.error.set("Account activation failed. Please try again.");
    }
  }
}