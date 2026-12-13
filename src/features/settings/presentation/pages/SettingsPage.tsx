import { useRef, useState, type ChangeEvent } from 'react';
import { Download, Eye, EyeOff, Image, Info, Monitor, Upload } from 'lucide-react';
import { ContainerFormat } from '../../../../core/components/ContainerFormat';
import { SnackBarFormat } from '../../../../core/components/SnackBarFormat';
import { speechService } from '../../../../core/audio/speech_service';
import { projectorChannel, type ProjectorScreen } from '../../../../core/realtime/projector_channel';
import { BIBLE_VERSIONS } from '../../../../core/utils/bible_constants';
import { localBackupSource, type LocalBackup } from '../../../backup/data/sources/local_backup_source';
import { BackgroundsDialog } from '../components/BackgroundsDialog';
import { LegalDialogs, type LegalModalType } from '../components/LegalDialogs';
import { useSettings } from '../hooks/useSettings';

// Página de configuración minimalista y limpia para móvil y escritorio
export function SettingsPage() {
  const { data, isLoading, error, updateSettings } = useSettings();
  const [bgModal, setBgModal] = useState(false);
  const [legalModal, setLegalModal] = useState<LegalModalType>(null);
  const [toast, setToast] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [backupPreview, setBackupPreview] = useState<{ backup: LocalBackup; name: string; count: number } | null>(null);
  const [screens, setScreens] = useState<ProjectorScreen[]>(() => {
    const saved = projectorChannel.getSavedScreen();
    return saved ? [saved] : [];
  });
  const [selectedScreenId, setSelectedScreenId] = useState(() => projectorChannel.getSavedScreen()?.id ?? '');
  const backupInput = useRef<HTMLInputElement>(null);
  const nextTheme = data.theme === 'dark' ? 'light' : 'dark';
  const voices = speechService.getVoices();
  const notify = (message: string, type: 'success' | 'error' = 'success') => {
    setToast(message);
    setToastType(type);
  };

  const exportBackup = () => {
    try {
      const backup = localBackupSource.exportBackup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `biblioteca-estudio-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      notify('Respaldo JSON generado.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo exportar el respaldo.', 'error');
    }
  };

  const previewBackup = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const parsed = localBackupSource.previewBackup(JSON.parse(await file.text()) as unknown);
      const count = Object.values(parsed.records).reduce((total, records) => total + records.length, 0);
      setBackupPreview({ backup: parsed, name: file.name, count });
      setToast('');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo leer el archivo de respaldo.', 'error');
    }
  };

  const mergeBackup = () => {
    if (!backupPreview) return;
    try {
      const count = localBackupSource.mergeBackup(backupPreview.backup);
      setBackupPreview(null);
      notify(`Respaldo fusionado. Se revisaron ${count} registros; las versiones más recientes se conservaron.`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudo fusionar el respaldo.', 'error');
    }
  };

  const detectProjectorScreens = async () => {
    try {
      const detected = await projectorChannel.detectScreens();
      setScreens(detected);
      const saved = projectorChannel.getSavedScreen();
      setSelectedScreenId(saved?.id ?? detected[0]?.id ?? '');
      notify(`Se detectaron ${detected.length} pantalla(s).`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'No se pudieron detectar pantallas.', 'error');
    }
  };

  return (
    <>
      <div className="page-header"><h2>Configuración</h2></div>
      <BackgroundsDialog
        open={bgModal}
        selectedBg={data.projectorBg}
        onSelect={(bg) => { updateSettings({ projectorBg: bg }); setToast('Fondo de presentación actualizado.'); }}
        onClose={() => setBgModal(false)}
      />
      <LegalDialogs type={legalModal} onClose={() => setLegalModal(null)} />
      <SnackBarFormat message={error || toast} type={error ? 'error' : toastType} onClose={() => setToast('')} />
      <input ref={backupInput} type="file" accept="application/json,.json" hidden onChange={previewBackup} />
      {backupPreview && (
        <div className="modal-backdrop" onClick={() => setBackupPreview(null)}>
          <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="backup-preview-title" onClick={(event) => event.stopPropagation()}>
            <h3 id="backup-preview-title">Fusionar respaldo</h3>
            <p><strong>{backupPreview.name}</strong> contiene {backupPreview.count} registros de datos locales.</p>
            <p>Se fusionarán con los datos de este dispositivo; si hay cambios distintos, gana el registro con fecha de actualización más reciente. La clave Gemini, el historial de Uriel y los fondos personalizados no se incluyen.</p>
            <div className="row-end">
              <button type="button" className="btn-secondary" onClick={() => setBackupPreview(null)}>Cancelar</button>
              <button type="button" className="btn-primary" onClick={mergeBackup}>Fusionar datos</button>
            </div>
          </div>
        </div>
      )}

      <ContainerFormat>
        <div className="col-gap">
          <div className="row-between">
            <h4>Tema</h4>
            <button type="button" className="btn-secondary" disabled={isLoading} onClick={() => updateSettings({ theme: nextTheme })}>
              {data.theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}
            </button>
          </div>
          <hr className="divider" />
          <div className="row-between">
            <h4>Fuente ({data.fontSize}px)</h4>
            <div className="row-gap">
              <span>a</span>
              <input type="range" min={16} max={60} step={1} value={data.fontSize} disabled={isLoading} className="form-range" onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })} />
              <span>A</span>
            </div>
          </div>
          <div className="row-between">
            <h4>Versión bíblica</h4>
            <select value={data.bibleVersion} disabled={isLoading} className="form-select" onChange={(e) => updateSettings({ bibleVersion: e.target.value })}>
              {BIBLE_VERSIONS.map((v) => <option key={v.id} value={v.id}>{v.label}</option>)}
            </select>
          </div>
          <hr className="divider" />
          <div className="row-between">
            <h4>Velocidad de voz ({data.ttsRate.toFixed(1)}x)</h4>
            <input type="range" min={0.5} max={2} step={0.1} value={data.ttsRate} disabled={isLoading} className="form-range" onChange={(e) => updateSettings({ ttsRate: Number(e.target.value) })} />
          </div>
          <div className="row-between">
            <h4>Voz</h4>
            <select value={data.ttsVoice} disabled={isLoading} className="form-select" onChange={(e) => updateSettings({ ttsVoice: e.target.value })}>
              <option value="">Predeterminada</option>
              {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}
            </select>
          </div>
          <hr className="divider" />
          <div className="col-gap">
            <div className="row-between">
              <h4>API Gemini (Uriel)</h4>
              <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer">Obtener clave</a>
            </div>
            <div className="masked-key-field">
              <input
                type="text"
                name="gemini_token"
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                data-lpignore="true"
                data-1p-ignore="true"
                value={data.geminiApiKey}
                placeholder="Clave API de Gemini"
                disabled={isLoading}
                className={`form-input ${showGeminiKey ? '' : 'masked-key'}`}
                onChange={(e) => updateSettings({ geminiApiKey: e.target.value })}
              />
              <button
                type="button"
                className="btn-secondary"
                aria-label={showGeminiKey ? 'Ocultar clave de Gemini' : 'Mostrar clave de Gemini'}
                aria-pressed={showGeminiKey}
                disabled={isLoading}
                onClick={() => setShowGeminiKey((visible) => !visible)}
              >
                {showGeminiKey ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>
          <hr className="divider" />
          <div className="col-gap">
            <div className="row-between">
              <h4>Pantalla de proyección</h4>
              <button type="button" className="btn-secondary" onClick={() => void detectProjectorScreens()}>
                <Monitor size={15} /><span>Detectar</span>
              </button>
            </div>
            {screens.length > 0 && (
              <select
                aria-label="Pantalla de proyección"
                className="form-select"
                value={selectedScreenId}
                onChange={(e) => {
                  const next = screens.find((s) => s.id === e.target.value) ?? null;
                  setSelectedScreenId(e.target.value);
                  projectorChannel.saveScreen(next);
                  if (next) notify(`Proyector asignado a ${next.label}.`);
                }}
              >
                {screens.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
            )}
          </div>
          <hr className="divider" />
          <h4>Sistema</h4>
          <div className="system-grid">
            <button type="button" className="btn-secondary" onClick={() => setBgModal(true)}><Image size={15} /><span>Fondo Presentación</span></button>
            <button type="button" className="btn-secondary" onClick={() => setLegalModal('support')}><Info size={15} /><span>Soporte / Ayuda</span></button>
            <button type="button" className="btn-secondary" onClick={exportBackup}><Download size={15} /><span>Exportar respaldo</span></button>
            <button type="button" className="btn-secondary" onClick={() => backupInput.current?.click()}><Upload size={15} /><span>Importar respaldo</span></button>
          </div>
        </div>
      </ContainerFormat>
    </>
  );
}
