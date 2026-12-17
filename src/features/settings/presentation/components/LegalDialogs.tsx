import { Info } from '../../../../core/theme/app_icon';

export type LegalModalType = 'support' | null;

// Diálogo con la información de soporte de la aplicación de escritorio
export function LegalDialogs({ type, onClose }: { type: LegalModalType; onClose: () => void }) {
  if (!type) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        {type === 'support' && (
          <>
            <div className="modal-header"><Info size={18} /><h3>Soporte y Ayuda</h3></div>
            <div className="modal-body col-gap">
              <p>Una aplicación moderna y fluida para leer, estudiar y meditar en la Palabra de Dios.</p>
              <h4>Características</h4>
              <p>• Múltiples versiones de la Biblia</p>
              <p>• Asistente Personal con Inteligencia Artificial (IA)</p>
              <p>• Búsqueda rápida de libros, versículos, palabras y frases</p>
              <p>• Modo Presentación con fondos dinámicos</p>
              <p>• Temas de estudio: Agrupa versículos para tus sermones</p>
              <p>• Escuela Sabática: Lección diaria y Versículo de Memoria</p>
              <p>• Centro de Estudio: Notas, marcadores y progreso</p>
              <p>• Lectura de Voz TTS: Audio en tiempo real</p>
              <p>• Diccionario Bíblico integrado y Material de Apoyo Ministerial</p>
              <h4>Atajos de Teclado</h4>
              <p>• <strong>↑ / ↓:</strong> Navegar versículos | <strong>← / →:</strong> Navegar capítulos o citas de tema</p>
              <p>• <strong>+ / -:</strong> Tamaño de fuente | <strong>B:</strong> Buscar Biblia/Libro</p>
              <p>• <strong>R:</strong> Abrir lectura RPSP | <strong>P:</strong> Modo Presentación</p>
              <p>• <strong>N:</strong> Añadir/Ver Nota | <strong>L:</strong> Iniciar/Detener lectura</p>
              <p>• <strong>T:</strong> Temas de Estudio | <strong>M:</strong> Centro de Estudio</p>
              <p>• <strong>F11:</strong> Pantalla completa | <strong>Escape:</strong> Cerrar paneles</p>
              <h4>Contacto</h4>
              <p>Para soporte, dudas o reportes de error, contacta al autor por WhatsApp al +52 961 241 2158.</p>
            </div>
          </>
        )}

        <div className="row-end"><button type="button" className="btn-secondary" onClick={onClose}>Cerrar</button></div>
      </div>
    </div>
  );
}
