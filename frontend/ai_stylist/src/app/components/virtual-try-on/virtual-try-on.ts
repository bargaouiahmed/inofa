import { Component, inject, signal, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AiService } from '../../services/ai-service';

@Component({
  selector: 'app-virtual-try-on',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './virtual-try-on.html',
  styleUrl: './virtual-try-on.css'
})
export class VirtualTryOnComponent implements OnDestroy {
  private aiService: AiService = inject(AiService);

  // File upload signals
  humanImage = signal<File | null>(null);
  productImage = signal<File | null>(null);

  // Preview URL signals
  humanImagePreview = signal<string | null>(null);
  productImagePreview = signal<string | null>(null);

  // UI state
  isGenerating = signal<boolean>(false);
  generatedImage = signal<string | null>(null);

  // Drag and drop state
  dragOverStates = {
    human: signal<boolean>(false),
    product: signal<boolean>(false)
  };

  onFileSelected(event: Event, type: string) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      this.handleFileSelection(input.files[0], type);
    }
  }

  onDragOver(event: DragEvent, type: string) {
    event.preventDefault();
    event.stopPropagation();
    this.dragOverStates[type as keyof typeof this.dragOverStates].set(true);
  }

  onDragLeave(event: DragEvent, type: string) {
    event.preventDefault();
    event.stopPropagation();
    this.dragOverStates[type as keyof typeof this.dragOverStates].set(false);
  }

  onDrop(event: DragEvent, type: string) {
    event.preventDefault();
    event.stopPropagation();
    this.dragOverStates[type as keyof typeof this.dragOverStates].set(false);
    
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        this.handleFileSelection(file, type);
      }
    }
  }

  private handleFileSelection(file: File, type: string) {
    // Clean up previous blob URL
    const currentPreview = this.getPreviewUrl(type);
    if (currentPreview) {
      URL.revokeObjectURL(currentPreview);
    }
    // Create new blob URL
    const previewUrl = URL.createObjectURL(file);
    this.setImageAndPreview(file, previewUrl, type);
  }

  private setImageAndPreview(file: File, previewUrl: string, type: string) {
    switch (type) {
      case 'human':
        this.humanImage.set(file);
        this.humanImagePreview.set(previewUrl);
        break;
      case 'product':
        this.productImage.set(file);
        this.productImagePreview.set(previewUrl);
        break;
    }
  }

  private getPreviewUrl(type: string): string | null {
    switch (type) {
      case 'human': return this.humanImagePreview();
      case 'product': return this.productImagePreview();
      default: return null;
    }
  }

  removeImage(type: string) {
    const previewUrl = this.getPreviewUrl(type);
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    this.setImageAndPreview(null as any, null as any, type);
  }

  async generateTryOn() {
    const humanImg = this.humanImage();
    const productImg = this.productImage();
    if (!humanImg) {
      alert('Please upload a human image first.');
      return;
    }
    if (!productImg) {
      alert('Please upload a product image.');
      return;
    }
    this.isGenerating.set(true);
    this.generatedImage.set(null);
    try {
      // Helper to convert File to Base64
      const fileToBase64 = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => {
            const result = reader.result as string;
            resolve(result.split(',')[1]); // Remove metadata
          };
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
      };
      const humanBase64 = await fileToBase64(humanImg);
      const productBase64 = await fileToBase64(productImg);
      const response = await this.aiService.virtualTryOn(humanBase64, productBase64);
      let base64Image: string | null = null;
      try {
        const parsed = typeof response === 'string' ? JSON.parse(response) : response;
        base64Image = parsed?.try_on_image ?? null;
      } catch {
        base64Image = response as string;
      }
      if (base64Image) {
        this.generatedImage.set(`data:image/jpeg;base64,${base64Image}`);
      } else {
        throw new Error('No image data found in response');
      }
    } catch (error) {
      console.error('Virtual try-on failed:', error);
      alert('Sorry, something went wrong while generating the try-on. Please try again.');
    } finally {
      this.isGenerating.set(false);
    }
  }

  resetAll() {
    // Clean up all blob URLs
    ['human', 'product'].forEach(type => {
      const previewUrl = this.getPreviewUrl(type);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    });
    // Reset all signals
    this.humanImage.set(null);
    this.productImage.set(null);
    this.humanImagePreview.set(null);
    this.productImagePreview.set(null);
    this.generatedImage.set(null);
  }


  ngOnDestroy() {
    // Clean up all blob URLs when component is destroyed
    ['human', 'product'].forEach(type => {
      const previewUrl = this.getPreviewUrl(type);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    });
  }
}
