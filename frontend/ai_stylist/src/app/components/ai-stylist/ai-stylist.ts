import { Component, inject, signal } from '@angular/core';
import { AiService } from '../../services/ai-service';

@Component({
  selector: 'app-ai-stylist',
  imports: [],
  templateUrl: './ai-stylist.html',
  styleUrl: './ai-stylist.css'
})
export class AiStylist {

  success = signal(false);
  loading=signal(true);
  error=signal(false);
  aiService = inject(AiService);
  report = signal<string | null>(null);
  generatedImage = signal<string | null>(null);
  occasion = signal<string>("");
  imageFile = signal<File | null>(null);
  imagePreview = signal<string | null>(null);

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      if (file.type.startsWith('image/')) {
        this.imageFile.set(file);
        const reader = new FileReader();
        reader.onload = () => {
          this.imagePreview.set(reader.result as string);
        };
        reader.readAsDataURL(file);
      } else {
        console.error("Selected file is not an image.");
      }
    }
  }
  
  async generateStylistReport() {
    if (!this.imageFile() || !this.occasion().trim()) {
      this.error.set(true);
      return;
    }
    this.loading.set(true);
    this.error.set(false);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64Image = (reader.result as string).split(',')[1];
        try {
          const response = await this.aiService.aiStylist(base64Image, this.occasion().trim());
          this.report.set(response.report);
          this.generatedImage.set("data:image/png;base64," + response.image_b64);
          this.success.set(true);
        }

  



}
