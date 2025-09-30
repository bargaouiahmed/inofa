import { Component, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { RateOutfit } from '../rate-outfit/rate-outfit';
import { ColorHarmonyComponent } from '../color-harmony/color-harmony';
import { VirtualTryOnComponent } from '../virtual-try-on/virtual-try-on';
import { AiStylist } from '../ai-stylist/ai-stylist';
import { Authservice } from '../../services/authservice';
import { CommonModule } from '@angular/common';

interface User {
  username: string;
  email: string;
  [key: string]: any;
}

@Component({
  selector: 'app-homepage',
  standalone: true,
  imports: [RateOutfit, ColorHarmonyComponent, VirtualTryOnComponent, AiStylist, CommonModule],
  templateUrl: './homepage.html',
  styleUrl: './homepage.css'
})
export class Homepage implements OnInit {
  activeTab = 'rate-outfit';
  currentUser = signal<User | null>(null);
  isLoadingUser = signal<boolean>(true);
  isLoggingOut = signal<boolean>(false);

  constructor(
    private authService: Authservice,
    private router: Router
  ) {}

  async ngOnInit() {
    await this.loadCurrentUser();
  }

  async loadCurrentUser() {
    try {
      this.isLoadingUser.set(true);
      const user = await this.authService.getCurrentUser();
      if (user) {
        this.currentUser.set(user as User);
        console.log('Current user loaded:', user);
      }
    } catch (error) {
      console.error('Failed to load current user:', error);
    } finally {
      this.isLoadingUser.set(false);
    }
  }

  async logout() {
    try {
      this.isLoggingOut.set(true);
      const success = await this.authService.logout();
      if (success) {
        console.log('Logout successful');
        this.router.navigate(['/']);
      } else {
        console.error('Logout failed');
        // Still redirect even if logout failed
        this.router.navigate(['/']);
      }
    } catch (error) {
      console.error('Logout error:', error);
      // Redirect anyway in case of error
      this.router.navigate(['/']);
    } finally {
      this.isLoggingOut.set(false);
    }
  }

  setActiveTab(tab: string) {
    this.activeTab = tab;
  }

  getUserDisplayName(): string {
    const user = this.currentUser();
    if (!user) return 'User';
    return user.username || user.email || 'User';
  }
}
