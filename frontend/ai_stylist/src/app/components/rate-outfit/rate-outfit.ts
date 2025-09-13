import { Component, inject, signal, OnDestroy } from '@angular/core';
import { AiService } from '../../ai-service';

@Component({
  selector: 'app-rate-outfit',
  standalone: true,
  imports: [],
  templateUrl: './rate-outfit.html',
  styleUrl: './rate-outfit.css'
})
export class RateOutfit implements OnDestroy {

  private aiService: AiService = inject(AiService);

  selectedFile = signal<File | null>(null);
  isAnalyzing = signal<boolean>(false);
  analysisResult = signal<string | null>(null);
  analysisScore = signal<number | null>(null);
  isDragOver = signal<boolean>(false);
  imagePreviewUrl = signal<string | null>(null);
  
  // Expose Math for template
  Math = Math;

  onFileSelected(event: any) {
    const file: File = event.target.files[0];
    this.handleFileSelection(file);
  }

  onDragOver(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(true);
  }

  onDragLeave(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);
  }

  onDrop(event: DragEvent) {
    event.preventDefault();
    event.stopPropagation();
    this.isDragOver.set(false);
    
    const files = event.dataTransfer?.files;
    if (files && files.length > 0) {
      const file = files[0];
      if (file.type.startsWith('image/')) {
        this.handleFileSelection(file);
      } else {
        console.error('Please select an image file');
      }
    }
  }

  private handleFileSelection(file: File) {
    // Clean up previous blob URL to prevent memory leaks
    if (this.imagePreviewUrl()) {
      URL.revokeObjectURL(this.imagePreviewUrl()!);
    }
    
    // Create new blob URL and cache it
    const previewUrl = URL.createObjectURL(file);
    this.imagePreviewUrl.set(previewUrl);
    
    this.selectedFile.set(file);
    // Reset previous results when new file is selected
    this.analysisResult.set(null);
    this.analysisScore.set(null);
  }

  getImagePreview(): string {
    return this.imagePreviewUrl() || '';
  }

  async analyzeOutfit(event: Event) {
    event.preventDefault();
    
    if (!this.selectedFile()) {
      console.error("No file selected");
      return;
    }

    this.isAnalyzing.set(true);
    
    const formData = new FormData();
    formData.append('image', this.selectedFile() as Blob);

    try {
      const response = await this.aiService.rateOutfit(formData);
      console.log("Analysis successful:", response);
      
      // Parse the response to extract score and text
      if (typeof response === 'string') {
        this.parseAnalysisResponse(response);
      } else {
        this.analysisResult.set("Analysis completed successfully");
      }
      
    } catch (error) {
      console.error("Analysis failed:", error);
      this.analysisResult.set("Sorry, something went wrong while analyzing the outfit. Please try again.");
    } finally {
      this.isAnalyzing.set(false);
    }
  }

  private parseAnalysisResponse(response: string) {
    // Look for score pattern like "Final Score: 85/100"
    const scoreMatch = response.match(/Final Score: (\d+)\/100/);
    
    if (scoreMatch) {
      const score = parseInt(scoreMatch[1], 10);
      this.analysisScore.set(score);
      // Remove the score line from the analysis text
      const analysisText = response.replace(scoreMatch[0], '').trim();
      this.analysisResult.set(analysisText);
    } else {
      this.analysisResult.set(response);
    }
  }

  getFormattedAnalysis(): string {
    if (!this.analysisResult()) return '';
    
    // Convert newlines to HTML line breaks
    return this.analysisResult()!.replace(/\n/g, '<br>');
  }

  async uploadImage() {
    // Legacy method - kept for compatibility
    await this.analyzeOutfit(new Event('submit'));
  }

  ngOnDestroy() {
    // Clean up blob URL when component is destroyed
    if (this.imagePreviewUrl()) {
      URL.revokeObjectURL(this.imagePreviewUrl()!);
    }
  }
}
