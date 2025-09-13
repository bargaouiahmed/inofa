import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AiService, ColorsCoherenceRequest } from '../../services/ai-service';

@Component({
  selector: 'app-color-harmony',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './color-harmony.html',
  styleUrl: './color-harmony.css'
})
export class ColorHarmonyComponent {
  private aiService: AiService = inject(AiService);

  // State signals
  selectedColors = signal<string[]>([]);
  currentColor = signal<string>('#a78bfa');
  isAnalyzing = signal<boolean>(false);
  analysisResult = signal<string | null>(null);
  analysisScore = signal<number | null>(null);
  
  // Constants
  readonly MAX_COLORS = 4;
  
  // Expose Math for template
  Math = Math;

  addColor() {
    const colors = this.selectedColors();
    if (colors.length < this.MAX_COLORS) {
      const newColor = this.currentColor();
      // Avoid duplicate colors
      if (!colors.includes(newColor)) {
        this.selectedColors.set([...colors, newColor]);
      }
    }
  }

  removeColor(index: number) {
    const colors = this.selectedColors();
    this.selectedColors.set(colors.filter((_, i) => i !== index));
  }

  resetColors() {
    this.selectedColors.set([]);
    this.analysisResult.set(null);
    this.analysisScore.set(null);
  }

  onColorChange(event: Event) {
    const target = event.target as HTMLInputElement;
    this.currentColor.set(target.value);
  }

  canAddColor(): boolean {
    const colors = this.selectedColors();
    return colors.length < this.MAX_COLORS && !colors.includes(this.currentColor());
  }

  getAddButtonText(): string {
    const colors = this.selectedColors();
    if (colors.length >= this.MAX_COLORS) {
      return 'Max Colors Reached';
    }
    if (colors.includes(this.currentColor())) {
      return 'Color Already Added';
    }
    return 'Add Color';
  }

  async analyzeColors(event: Event) {
    event.preventDefault();
    
    const colors = this.selectedColors();
    if (colors.length < 2) {
      alert("Please select at least two colors to analyze.");
      return;
    }

    this.isAnalyzing.set(true);
    this.analysisResult.set(null);
    this.analysisScore.set(null);

    try {
      const request: ColorsCoherenceRequest = { colors };
      const response = await this.aiService.rateColorCoherence(request);
      console.log("Color analysis successful:", response);
      
      this.parseAnalysisResponse(response);
      
    } catch (error) {
      console.error("Color analysis failed:", error);
      this.analysisResult.set("Sorry, something went wrong while analyzing the colors. Please try again.");
    } finally {
      this.isAnalyzing.set(false);
    }
  }

  private parseAnalysisResponse(response: string) {
    let analysisText = response;
    
    // Try to parse as JSON first (backend might return JSON)
    try {
      const jsonResponse = JSON.parse(response);
      if (jsonResponse.rating) {
        analysisText = jsonResponse.rating;
      }
    } catch (e) {
      // If not JSON, treat as plain text
    }
    
    // Look for various score patterns
    const scorePatterns = [
      /Rating:\s*(\d+)\/10/i,
      /Final Score:\s*(\d+)\/100/i,
      /Score:\s*(\d+)\/100/i,
      /(\d+)\s*out of\s*10/i,
      /(\d+)\/10/,
      /(\d+)\/100/
    ];
    
    let foundScore = null;
    for (const pattern of scorePatterns) {
      const match = analysisText.match(pattern);
      if (match) {
        let score = parseInt(match[1], 10);
        // Convert 10-scale scores to 100-scale
        if (pattern.toString().includes('/10') || pattern.toString().includes('out of')) {
          score = score * 10;
        }
        foundScore = score;
        // Remove the score line from the analysis text
        analysisText = analysisText.replace(match[0], '').trim();
        break;
      }
    }
    
    if (foundScore !== null) {
      this.analysisScore.set(foundScore);
    }
    
    this.analysisResult.set(analysisText);
  }

  getFormattedAnalysis(): string {
    if (!this.analysisResult()) return '';
    
    let formatted = this.analysisResult()!;
    
    // Convert newlines to HTML line breaks first
    formatted = formatted.replace(/\n/g, '<br>');
    
    // Style main section headers (lines with **text:** pattern)
    formatted = formatted.replace(/\*\*([^*]+):\*\*/g, '<div class="text-indigo-200 font-bold text-lg mt-6 mb-3 border-b border-indigo-500/30 pb-1">$1:</div>');
    
    // Style subsection headers (lines ending with : but not in ** format)
    formatted = formatted.replace(/(<br>|^)([A-Z][^<]*[a-z][^<]*:)(<br>|$)/gm, '$1<div class="text-indigo-300 font-semibold text-base mt-4 mb-2">$2</div>$3');
    
    // Style numbered items (1. 2. 3. etc.)
    formatted = formatted.replace(/(<br>|^)(\d+\.\s+)([^<]*?)(<br>|$)/gm, '$1<div class="mt-3 mb-2"><span class="text-indigo-400 font-bold">$2</span><span class="text-gray-200">$3</span></div>$4');
    
    // Convert **text** to bold (but not the headers we already processed)
    formatted = formatted.replace(/\*\*([^*]+)\*\*/g, '<strong class="text-white font-bold">$1</strong>');
    
    // Convert *text* to italic  
    formatted = formatted.replace(/\*([^*]+)\*/g, '<em class="italic text-gray-300">$1</em>');
    
    // Style bullet points with * at start of line
    formatted = formatted.replace(/(<br>|^)\s*\*\s+([^<]*?)(<br>|$)/gm, '$1<div class="ml-4 my-1"><span class="text-indigo-300 mr-2">•</span><span class="text-gray-300">$2</span></div>$3');
    
    // Style color codes (#hexcode)
    formatted = formatted.replace(/(#[0-9a-fA-F]{6})/g, '<span class="inline-flex items-center bg-gray-800 px-2 py-1 rounded text-sm font-mono"><span class="w-3 h-3 rounded-full border border-white/20 mr-2" style="background-color: $1"></span>$1</span>');
    
    // Style garment suggestions (lines starting with "Garment:")
    formatted = formatted.replace(/(<br>|^)(\s*\*\s+\*\*Garment:\*\*\s*)([^<]*?)(<br>|$)/gm, '$1<div class="ml-8 my-2 p-2 bg-white/5 rounded"><strong class="text-violet-300">Garment:</strong> <span class="text-gray-300">$3</span></div>$4');
    
    // Clean up multiple breaks and add proper spacing
    formatted = formatted.replace(/(<br>\s*){3,}/g, '<br><div class="my-4"></div>');
    formatted = formatted.replace(/(<br>\s*){2}/g, '<br><div class="my-2"></div>');
    
    // Add spacing after major sections
    formatted = formatted.replace(/(<\/div>)(<br>)([A-Z])/g, '$1<div class="my-4"></div>$2$3');
    
    return formatted;
  }
}
