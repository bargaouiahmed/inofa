import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AiService } from '../../services/ai-service';

@Component({
  selector: 'app-ai-stylist',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './ai-stylist.html',
  styleUrl: './ai-stylist.css'
})
export class AiStylist {

  success = signal(false);
  loading = signal(false);
  error = signal(false);
  aiService = inject(AiService);
  report = signal<string | null>(null);
  generatedImage = signal<string | null>(null);
  occasion = signal<string>('');
  imageFile = signal<File | null>(null);
  imagePreview = signal<string | null>(null);
  isDragOver = signal<boolean>(false);

  // Expose Math to template if needed later
  Math = Math;

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];
      this.processFile(file);
    }
  }

  private processFile(file: File) {
    if (!file.type.startsWith('image/')) {
      console.error('Selected file is not an image.');
      this.error.set(true);
      return;
    }
    this.error.set(false);
    this.imageFile.set(file);
    const reader = new FileReader();
    reader.onload = () => {
      this.imagePreview.set(reader.result as string);
    };
    reader.onerror = (e) => {
      console.error('Failed to read image file:', e);
      this.error.set(true);
    };
    reader.readAsDataURL(file);
  }

  clear() {
    this.imageFile.set(null);
    this.imagePreview.set(null);
    this.report.set(null);
    this.generatedImage.set(null);
    this.success.set(false);
    this.error.set(false);
  }

  async generateStylistReport() {
    if (!this.imageFile() || !this.occasion().trim()) {
      this.error.set(true);
      return;
    }

    this.loading.set(true);
    this.error.set(false);
    this.success.set(false);

    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64Image = (reader.result as string).split(',')[1];
        const response = await this.aiService.aiStylist(base64Image, this.occasion().trim());
        // Backend returns { image_b64, report }
        if (response) {
          // Safely set image and report
          if ((response as any).image_b64) {
            this.generatedImage.set('data:image/png;base64,' + (response as any).image_b64);
          }
          if ((response as any).report) {
            this.report.set((response as any).report);
          } else {
            this.report.set(JSON.stringify(response));
          }
          this.success.set(true);
        } else {
          this.report.set('No response from AI Stylist service.');
          this.error.set(true);
        }
      } catch (e) {
        console.error('Error during AI Stylist:', e);
        this.report.set('Sorry, something went wrong while requesting the AI Stylist.');
        this.error.set(true);
      } finally {
        this.loading.set(false);
      }
    };
    reader.onerror = (e) => {
      console.error('Failed to read file:', e);
      this.error.set(true);
      this.loading.set(false);
    };
    reader.readAsDataURL(this.imageFile()!);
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
      this.processFile(file);
    }
  }

  // Convert backend markdown-like report to styled HTML similar to other components
  getFormattedReport(): string {
    if (!this.report()) return '';
    let formatted = this.report()!;

    // Try to parse JSON wrapper
    try {
      const maybeJson = JSON.parse(formatted);
      if (maybeJson.report) formatted = maybeJson.report;
    } catch (e) {
      // not JSON
    }

    // Remove repeated prompt/instruction blocks the backend may echo back.
    // Remove lines like: these**Occasion: ...** and any **Important note: ...** blocks.
    try {
      // Remove any '**Important note: ...**' blocks (multi-line) or lines that start with Important note
      formatted = formatted.replace(/\*\*Important note:[\s\S]*?\*\*/gi, '');
      // Remove '**Occasion: ...**' lines, possibly prefixed by 'these'
      formatted = formatted.replace(/(?:these\s*)?\*\*Occasion:[^*]*\*\*/gi, '');
      // Also remove any standalone 'Important note:' lines
      formatted = formatted.replace(/Important note:\s*[^\n]*\n?/gi, '');
    } catch (e) {
      // ignore
    }

    // Convert newlines to <br>
    formatted = formatted.replace(/\r\n|\r|\n/g, '<br>');

    // Style main section headers written as **Header:**
    formatted = formatted.replace(/\*\*([^*]+):\*\*/g, '<div class="text-indigo-200 font-bold text-lg mt-6 mb-3 border-b border-indigo-500/30 pb-1">$1:</div>');

    // Style subsection headers (lines ending with :)
    formatted = formatted.replace(/(<br>|^)([A-Z][^<]*[a-z][^<]*:)(<br>|$)/gm, '$1<div class="text-indigo-300 font-semibold text-base mt-4 mb-2">$2</div>$3');

    // Numbered items
    formatted = formatted.replace(/(<br>|^)(\d+\.\s+)([^<]*?)(<br>|$)/gm, '$1<div class="mt-3 mb-2"><span class="text-indigo-400 font-bold">$2</span><span class="text-gray-200">$3</span></div>$4');

    // Bold and italics
    formatted = formatted.replace(/\*\*([^*]+)\*\*/g, '<strong class="text-white font-bold">$1</strong>');
    formatted = formatted.replace(/\*([^*]+)\*/g, '<em class="italic text-gray-300">$1</em>');

    // Bullet points starting with *
    formatted = formatted.replace(/(<br>|^)[ \t]*\*\s+([^<]*?)(<br>|$)/gm, '$1<div class="ml-4 my-1"><span class="text-indigo-300 mr-2">•</span><span class="text-gray-300">$2</span></div>$3');

    // Color hex codes
    formatted = formatted.replace(/(#[0-9a-fA-F]{6})/g, '<span class="inline-flex items-center bg-gray-800 px-2 py-1 rounded text-sm font-mono"><span class="w-3 h-3 rounded-full border border-white/20 mr-2" style="background-color: $1"></span>$1</span>');

    // Clean multiple breaks
    formatted = formatted.replace(/(<br>\s*){3,}/g, '<br><div class="my-4"></div>');
    formatted = formatted.replace(/(<br>\s*){2}/g, '<br><div class="my-2"></div>');

    return formatted;
  }

  downloadImage() {
    const dataUrl = this.generatedImage();
    if (!dataUrl) return;
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = 'ai-stylist-result.png';
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

}
