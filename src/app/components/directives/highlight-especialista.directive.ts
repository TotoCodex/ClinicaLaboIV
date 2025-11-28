import { Directive, ElementRef, Renderer2, OnInit, Input } from '@angular/core';

@Directive({
  selector: '[appHighlightEspecialista]',
  standalone: true
})
export class HighlightEspecialistaDirective implements OnInit {
  @Input('appHighlightEspecialista') userType?: string;

  constructor(private el: ElementRef, private renderer: Renderer2) {}

  ngOnInit() {
    if (this.userType === 'especialista') {
      this.renderer.setStyle(this.el.nativeElement, 'background-color', '#bbdefb'); // azul claro
      this.renderer.setStyle(this.el.nativeElement, 'color', '#0d47a1');
      this.renderer.setStyle(this.el.nativeElement, 'border', '1px solid #90caf9');
      this.renderer.setStyle(this.el.nativeElement, 'font-weight', '600');
      this.renderer.setStyle(this.el.nativeElement, 'border-radius', '8px');
      this.renderer.setStyle(this.el.nativeElement, 'padding', '0.5rem 1rem');
      this.renderer.setStyle(this.el.nativeElement, 'cursor', 'pointer');
    }
  }
}
