import { Component, inject, signal, OnDestroy } from '@angular/core';
import { AiService } from '../../services/ai-service';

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
      
      // Handle different response types
      if (typeof response === 'object' && response !== null) {
        // If response is an object (JSON), extract rating
        const responseObj = response as any;
        if (responseObj.rating) {
          this.parseAnalysisResponse(responseObj.rating);
        } else {
          this.analysisResult.set(JSON.stringify(response, null, 2));
        }
      } else if (typeof response === 'string') {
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
    try {
      // Try to parse as JSON first
      const jsonResponse = JSON.parse(response);
      if (jsonResponse.rating) {
        this.analysisResult.set(jsonResponse.rating);
        return;
      }
    } catch (e) {
      // If not JSON, treat as plain text
    }
    
    // Look for score pattern like "Final Score: 85/100" or "Rating: 8.5/10"
    const scoreMatch = response.match(/(?:Final Score: (\d+)\/100|Rating: ([\d.]+)\/10)/);
    
    if (scoreMatch) {
      let score: number;
      if (scoreMatch[1]) {
        // Final Score format (x/100)
        score = parseInt(scoreMatch[1], 10);
      } else if (scoreMatch[2]) {
        // Rating format (x.x/10) - convert to 100 scale
        score = Math.round(parseFloat(scoreMatch[2]) * 10);
      }
      this.analysisScore.set(score!);
      // Remove the score line from the analysis text
      const analysisText = response.replace(scoreMatch[0], '').trim();
      this.analysisResult.set(analysisText);
    } else {
      this.analysisResult.set(response);
    }
  }

  getFormattedAnalysis(): string {
    if (!this.analysisResult()) return '';
    
    let formatted = this.analysisResult()!;
    
    // Convert **text** to bold
    formatted = formatted.replace(/\*\*(.*?)\*\*/g, '<strong class="text-white font-bold">$1</strong>');
    
    // Convert *text* to italic
    formatted = formatted.replace(/\*(.*?)\*/g, '<em class="italic">$1</em>');
    
    // Convert newlines to HTML line breaks
    formatted = formatted.replace(/\n/g, '<br>');
    
    // Convert bullet points (lines starting with *)
    formatted = formatted.replace(/^(\s*)\*\s+(.*)$/gm, '$1<span class="text-indigo-300">•</span> $2');
    
    // Add spacing between sections (double line breaks)
    formatted = formatted.replace(/<br><br>/g, '<br><br class="my-2">');
    
    // Style section headers (lines ending with :)
    formatted = formatted.replace(/^(.+:)(<br>)/gm, '<span class="text-indigo-200 font-semibold">$1</span>$2');
    
    return formatted;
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
