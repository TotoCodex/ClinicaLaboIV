import { Directive, ElementRef, Renderer2, OnInit, Input } from '@angular/core';

@Directive({
  selector: '[appHighlightAdmin]',
  standalone: true
})
export class HighlightAdminDirective implements OnInit {
  @Input('appHighlightAdmin') userType?: string;

  constructor(private el: ElementRef, private renderer: Renderer2) {}

  ngOnInit() {
    if (this.userType === 'admin') {
      this.renderer.setStyle(this.el.nativeElement, 'background-color', '#ffe0b2'); // naranja claro
      this.renderer.setStyle(this.el.nativeElement, 'color', '#e65100');
      this.renderer.setStyle(this.el.nativeElement, 'border', '1px solid #ffcc80');
      this.renderer.setStyle(this.el.nativeElement, 'font-weight', '600');
      this.renderer.setStyle(this.el.nativeElement, 'border-radius', '8px');
      this.renderer.setStyle(this.el.nativeElement, 'padding', '0.5rem 1rem');
      this.renderer.setStyle(this.el.nativeElement, 'cursor', 'pointer');
    }
  }
}
