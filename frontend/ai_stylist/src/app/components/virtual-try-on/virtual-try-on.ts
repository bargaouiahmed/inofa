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
  topImage = signal<File | null>(null);
  bottomImage = signal<File | null>(null);
  shoesImage = signal<File | null>(null);
  accessoriesImage = signal<File | null>(null);
  outerwearImage = signal<File | null>(null);

  // Preview URL signals
  humanImagePreview = signal<string | null>(null);
  topImagePreview = signal<string | null>(null);
  bottomImagePreview = signal<string | null>(null);
  shoesImagePreview = signal<string | null>(null);
  accessoriesImagePreview = signal<string | null>(null);
  outerwearImagePreview = signal<string | null>(null);

  // UI state
  isGenerating = signal<boolean>(false);
  generatedImage = signal<string | null>(null);
  stylePreference = signal<string>('photorealistic');
  background = signal<string>('neutral studio background');

  // Drag and drop state
  dragOverStates = {
    human: signal<boolean>(false),
    top: signal<boolean>(false),
    bottom: signal<boolean>(false),
    shoes: signal<boolean>(false),
    accessories: signal<boolean>(false),
    outerwear: signal<boolean>(false)
  };

  // Style options
  styleOptions = [
    { value: 'photorealistic', label: 'Photorealistic' },
    { value: 'stylized', label: 'Stylized' },
    { value: 'artistic', label: 'Artistic' }
  ];

  backgroundOptions = [
    { value: 'neutral studio background', label: 'Studio Background' },
    { value: 'white background', label: 'White Background' },
    { value: 'outdoor setting', label: 'Outdoor Setting' },
    { value: 'indoor setting', label: 'Indoor Setting' }
  ];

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
      case 'top':
        this.topImage.set(file);
        this.topImagePreview.set(previewUrl);
        break;
      case 'bottom':
        this.bottomImage.set(file);
        this.bottomImagePreview.set(previewUrl);
        break;
      case 'shoes':
        this.shoesImage.set(file);
        this.shoesImagePreview.set(previewUrl);
        break;
      case 'accessories':
        this.accessoriesImage.set(file);
        this.accessoriesImagePreview.set(previewUrl);
        break;
      case 'outerwear':
        this.outerwearImage.set(file);
        this.outerwearImagePreview.set(previewUrl);
        break;
    }
  }

  private getPreviewUrl(type: string): string | null {
    switch (type) {
      case 'human': return this.humanImagePreview();
      case 'top': return this.topImagePreview();
      case 'bottom': return this.bottomImagePreview();
      case 'shoes': return this.shoesImagePreview();
      case 'accessories': return this.accessoriesImagePreview();
      case 'outerwear': return this.outerwearImagePreview();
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
    if (!humanImg) {
      alert('Please upload a human image first.');
      return;
    }

    // Check if at least one clothing item is selected
    if (!this.topImage() && !this.bottomImage() && !this.shoesImage() && 
        !this.accessoriesImage() && !this.outerwearImage()) {
      alert('Please upload at least one clothing item.');
      return;
    }

    this.isGenerating.set(true);
    this.generatedImage.set(null);

    try {
      const response = await this.aiService.virtualTryOn(
        humanImg,
        this.topImage() || undefined,
        this.bottomImage() || undefined,
        this.shoesImage() || undefined,
        this.accessoriesImage() || undefined,
        this.outerwearImage() || undefined,
        this.stylePreference(),
        this.background()
      );

      // Response is base64 image data
      this.generatedImage.set(`data:image/jpeg;base64,${response}`);
    } catch (error) {
      console.error('Virtual try-on failed:', error);
      alert('Sorry, something went wrong while generating the try-on. Please try again.');
    } finally {
      this.isGenerating.set(false);
    }
  }

  resetAll() {
    // Clean up all blob URLs
    ['human', 'top', 'bottom', 'shoes', 'accessories', 'outerwear'].forEach(type => {
      const previewUrl = this.getPreviewUrl(type);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    });

    // Reset all signals
    this.humanImage.set(null);
    this.topImage.set(null);
    this.bottomImage.set(null);
    this.shoesImage.set(null);
    this.accessoriesImage.set(null);
    this.outerwearImage.set(null);

    this.humanImagePreview.set(null);
    this.topImagePreview.set(null);
    this.bottomImagePreview.set(null);
    this.shoesImagePreview.set(null);
    this.accessoriesImagePreview.set(null);
    this.outerwearImagePreview.set(null);

    this.generatedImage.set(null);
    this.stylePreference.set('photorealistic');
    this.background.set('neutral studio background');
  }

  onStylePreferenceChange(event: Event) {
    const target = event.target as HTMLSelectElement;
    if (target && target.value) {
      this.stylePreference.set(target.value);
    }
  }

  onBackgroundChange(event: Event) {
    const target = event.target as HTMLSelectElement;
    if (target && target.value) {
      this.background.set(target.value);
    }
  }

  ngOnDestroy() {
    // Clean up all blob URLs when component is destroyed
    ['human', 'top', 'bottom', 'shoes', 'accessories', 'outerwear'].forEach(type => {
      const previewUrl = this.getPreviewUrl(type);
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    });
  }
}
