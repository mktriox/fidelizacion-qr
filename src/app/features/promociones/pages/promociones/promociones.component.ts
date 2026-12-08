import { Component, inject, ElementRef, ViewChild, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { NotificationService } from '../../../../core/services/notification.service';
import html2canvas from 'html2canvas';

@Component({
  selector: 'app-promociones',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="card">
      <h2>🎉 Creador de Promociones</h2>
      <p style="color: var(--text-muted); margin-bottom: 20px;">Crea la oferta, sube una imagen y descárgala para Instagram.</p>

      <div class="grid-2">
        <!-- Formulario -->
        <div>
          <div class="form-group">
            <label>Imagen de Fondo / Referencia (Opcional)</label>
            <div style="display: flex; gap: 8px; align-items: center;">
              <input
                #fileInput
                type="file"
                (change)="onFileSelected($event)"
                accept="image/*"
                class="form-control"
                style="padding: 8px; flex: 1;">

              @if (imagenFondo()) {
                <button
                  class="btn-danger btn-sm"
                  style="padding: 8px 12px; background: #fee2e2; color: #ef4444; border: 1px solid #fecaca;"
                  (click)="eliminarImagen()"
                  title="Quitar imagen">
                  🗑️
                </button>
              }
            </div>
          </div>

          <div class="form-group">
            <label>Título de la Promoción</label>
            <input [(ngModel)]="promo.titulo" placeholder="Ej: Noche de Cócteles">
          </div>
          <div class="form-group">
            <label>Descuento / Oferta (Opcional)</label>
            <input [(ngModel)]="promo.descuento" placeholder="Ej: 2x1 en Gin o 20% OFF">
          </div>
          <div class="form-group">
            <label>Descripción corta</label>
            <textarea [(ngModel)]="promo.descripcion" rows="3" placeholder="Ej: Válido solo los viernes de 20:00 a 23:00 hrs."></textarea>
          </div>

          <div class="btn-group" style="margin-top: 16px;">
            <button class="btn-primary" (click)="generarYDescargarImagen()">⬇️ Descargar Imagen</button>
            <button class="btn-success" style="background: #25D366;" (click)="copiarTextoInstagram()">📋 Copiar Texto IG</button>
          </div>
        </div>

        <!-- Tarjeta Visual (La que se descarga) -->
        <!-- Tarjeta Visual (La que se descarga) -->
        <div>
          <div #tarjetaRef style="width: 100%; max-width: 400px; aspect-ratio: 4/5; background: #1e293b; border-radius: 16px; color: white; display: flex; flex-direction: column; justify-content: flex-end; box-shadow: 0 10px 25px rgba(0,0,0,0.5); border: 1px solid #334155; overflow: hidden; position: relative;">

            <!-- Imagen de fondo cargada -->
            @if (imagenFondo()) {
              <img [src]="imagenFondo()" style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; object-fit: cover; z-index: 1;" alt="Fondo">

              <!-- Degradado oscuro (más fuerte abajo para que el texto resalte) -->
              <div style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: linear-gradient(to bottom, rgba(15,23,42,0) 40%, rgba(15,23,42,0.8) 80%, rgba(15,23,42,0.95) 100%); z-index: 2;"></div>
            } @else {
              <!-- Logo de fondo sutil si no hay imagen -->
              <img src="/logo.png" style="position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); width: 80%; opacity: 0.05; pointer-events: none; z-index: 1;" alt="bg-logo">
            }

            <!-- Contenido (abajo, con z-index mayor para estar sobre la imagen) -->
            <div style="z-index: 3; position: relative; padding: 30px;">

              <!-- Título -->
              <h1 style="font-size: 2.2rem; line-height: 1.1; margin: 0 0 12px 0; color: #ffffff; text-shadow: 1px 1px 4px rgba(0,0,0,0.8);">
                {{ promo.titulo || 'Título de la Promoción' }}
              </h1>

              <!-- Descuento (Nuevo estilo más limpio) -->
              @if (promo.descuento) {
                <div style="display: inline-block; padding: 6px 14px; border-radius: 8px; font-weight: 700; font-size: 1.1rem; margin-bottom: 15px; background: rgba(79, 70, 229, 0.9); backdrop-filter: blur(4px); box-shadow: 0 4px 10px rgba(0,0,0,0.3); border: 1px solid rgba(255,255,255,0.2);">
                  {{ promo.descuento }}
                </div>
              }

              <!-- Descripción -->
              <p style="font-size: 1.05rem; color: #e2e8f0; line-height: 1.4; margin: 0; text-shadow: 1px 1px 3px rgba(0,0,0,0.8);">
                {{ promo.descripcion || 'Escribe una descripción atractiva para tus clientes...' }}
              </p>

              <!-- Marca (al final) -->
              <div style="margin-top: 24px; border-top: 1px solid rgba(255,255,255,0.2); padding-top: 12px;">
                <p style="font-size: 0.8rem; color: #cbd5e1; text-transform: uppercase; letter-spacing: 2px; font-weight: bold; margin: 0;">
                  Botillería Tercer Tiempo
                </p>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class PromocionesComponent {
  @ViewChild('tarjetaRef') tarjetaRef!: ElementRef;
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
  private notify = inject(NotificationService);

  promo = {
    titulo: '',
    descripcion: '',
    descuento: ''
  };

  // Signal para guardar la imagen en Base64
  imagenFondo = signal<string | null>(null);

  // Método para leer la imagen que sube el usuario
  onFileSelected(event: any) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.imagenFondo.set(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  }

  async generarYDescargarImagen() {
    if (!this.tarjetaRef) return;

    try {
      this.notify.info('Generando imagen...');

      const options = {
        scale: 2,
        useCORS: true,
        backgroundColor: null
      } as any;

      const canvas = await html2canvas(this.tarjetaRef.nativeElement, options);

      const link = document.createElement('a');
      link.download = `Promo-${this.promo.titulo.replace(/\s+/g, '-') || 'TercerTiempo'}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();

      this.notify.success('Imagen descargada con éxito ✅');
    } catch (e) {
      this.notify.error('Error generando la imagen');
      console.error(e);
    }
  }

  eliminarImagen(){
    this.imagenFondo.set(null);
    if(this.fileInput){
      this.fileInput.nativeElement.value='';
    }
  }
  copiarTextoInstagram() {
    const hashtags = '#Botilleria #TercerTiempo #Promo #Oferta #HappyHour #Vinos #Cervezas #Cocteles';
    const texto = `🍻 ¡${this.promo.titulo || 'Gran Promoción'}! 🍻\n\n${this.promo.descuento ? '🔥 ' + this.promo.descuento + '\n\n' : ''}${this.promo.descripcion}\n\n📍 ¡Te esperamos en Botillería Tercer Tiempo!\n\n${hashtags}`;

    navigator.clipboard.writeText(texto).then(() => {
      this.notify.success('Texto copiado al portapapeles. ¡Pégalo en Instagram!');
    }).catch(() => {
      this.notify.error('No se pudo copiar el texto');
    });
  }
}
