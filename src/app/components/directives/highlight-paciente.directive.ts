import { Directive, ElementRef, Renderer2, OnInit, Input } from '@angular/core';
import { RendererStyleFlags2 } from '@angular/core';

@Directive({
selector: '[appHighlightPaciente]',
standalone: true
})
export class HighlightPacienteDirective implements OnInit {
@Input('appHighlightPaciente') userType?: string;

constructor(private el: ElementRef, private renderer: Renderer2) {}

ngOnInit() {
if (this.userType === 'paciente') {
const flags = RendererStyleFlags2.Important;
this.renderer.setStyle(this.el.nativeElement, 'background-color', '#c8e6c9', flags);
this.renderer.setStyle(this.el.nativeElement, 'color', '#2e7d32', flags);
this.renderer.setStyle(this.el.nativeElement, 'border', '1px solid #a5d6a7', flags);
this.renderer.setStyle(this.el.nativeElement, 'font-weight', '600', flags);
this.renderer.setStyle(this.el.nativeElement, 'border-radius', '8px', flags);
this.renderer.setStyle(this.el.nativeElement, 'padding', '0.5rem 1rem', flags);
this.renderer.setStyle(this.el.nativeElement, 'cursor', 'pointer', flags);
}
}
}