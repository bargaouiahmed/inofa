import { Component } from '@angular/core';
import { RateOutfit } from '../rate-outfit/rate-outfit';

@Component({
  selector: 'app-homepage',
  standalone: true,
  imports: [RateOutfit],
  templateUrl: './homepage.html',
  styleUrl: './homepage.css'
})
export class Homepage {
  activeTab = 'rate-outfit';

  setActiveTab(tab: string) {
    this.activeTab = tab;
  }
}
