import { Component, EventEmitter, Output, OnDestroy, AfterViewInit } from '@angular/core';
import { Html5Qrcode } from 'html5-qrcode';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-lector-qr',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div style="text-align: center;">
      <!-- Contenedor de la cámara -->
      <div id="reader" style="width: 100%; max-width: 400px; margin: 0 auto; border-radius: 12px; overflow: hidden; border: 2px solid var(--primary);"></div>

      <button class="btn-danger btn-sm" style="margin-top: 16px; width: 100%;" (click)="detener()">Detener Cámara</button>

      @if (error) {
        <p style="color: var(--danger); margin-top: 12px; font-size: 0.85rem;">{{ error }}</p>
      }
    </div>
  `
})
export class LectorQrComponent implements AfterViewInit, OnDestroy {
  @Output() qrEscaneado = new EventEmitter<string>();

  private html5QrCode!: Html5Qrcode;
  error = '';

  ngAfterViewInit() {
    this.iniciar();
  }

  async iniciar() {
    try {
      this.html5QrCode = new Html5Qrcode("reader");
      await this.html5QrCode.start(
        { facingMode: "environment" }, // Usa la cámara trasera si está en móvil, la webcam en PC
        {
          fps: 10,
          qrbox: { width: 250, height: 250 }
        },
        (decodedText) => {
          this.qrEscaneado.emit(decodedText);
          this.detener(); // Detiene la cámara al leer un código
        },
        (errorMessage) => {
          // Ignoramos los errores de lectura constante (cuando no hay QR en pantalla)
        }
      );
    } catch (err: any) {
      this.error = 'No se pudo acceder a la cámara. Verifica los permisos.';
      console.error(err);
    }
  }

  async detener() {
    if (this.html5QrCode && this.html5QrCode.isScanning) {
      await this.html5QrCode.stop();
      this.html5QrCode.clear();
    }
  }

  ngOnDestroy() {
    this.detener();
  }
}
