import { useCallback, useEffect, useRef, useState, type ChangeEvent, type MouseEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { Check, Download, Eye, EyeOff, Image, Info, Monitor, Send, ShieldCheck, Trash2, Upload } from '../../../../core/theme/app_icon';
import { LegalConsentDialog, LegalDialogs, WHATSAPP_SUPPORT_URL, type LegalModalType } from '../components/LegalDialogs';
import { ContainerFormat } from '../../../../core/components/ContainerFormat';
import { SnackBarFormat } from '../../../../core/components/SnackBarFormat';
import { speechService } from '../../../../core/audio/speech_service';
import { projectorChannel, type ProjectorScreen } from '../../../../core/realtime/projector_channel';
import { BIBLE_VERSIONS } from '../../../../core/utils/bible_constants';
import { localBackupSource, MAX_BACKUP_SIZE_BYTES, type LocalBackup } from '../../../backup/data/sources/local_backup_source';
import { useCloudBackup } from '../../../sync/presentation/hooks/useCloudBackup';
import { ACCENT_PRESETS } from '../../domain/entities/AppSettings';
import type { ThemeMode } from '../../../../core/storage/app_storage';
import { BackgroundsDialog } from '../components/BackgroundsDialog';
import { useSettings } from '../hooks/useSettings';

// Página de configuración minimalista y limpia para móvil y escritorio
export function SettingsPage() {
  const { data, isLoading, error, updateSettings } = useSettings();
  const location = useLocation();
  const [bgModal, setBgModal] = useState(false);
  const [legalModal, setLegalModal] = useState<LegalModalType>(null);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [toast, setToast] = useState('');
  const [toastType, setToastType] = useState<'success' | 'error' | 'info'>('success');
  const [showGeminiKey, setShowGeminiKey] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);
  const [backupPreview, setBackupPreview] = useState<{ backup: LocalBackup; name: string; count: number } | null>(null);
  const [screens, setScreens] = useState<ProjectorScreen[]>(() => {
    const saved = projectorChannel.getSavedScreen();
    return saved ? [saved] : [];
  });
  const [selectedScreenId, setSelectedScreenId] = useState(() => projectorChannel.getSavedScreen()?.id ?? '');
  const backupInput = useRef<HTMLInputElement>(null);
  const geminiSettingsRef = useRef<HTMLDivElement>(null);
  const highlightGeminiApiKey = (location.state as { highlightGeminiApiKey?: boolean } | null)?.highlightGeminiApiKey ?? false;
  const themeOptions: ReadonlyArray<{ id: ThemeMode; label: string }> = [
    { id: 'system', label: 'Sistema' },
    { id: 'light', label: 'Claro' },
    { id: 'dark', label: 'Oscuro' },
  ];
  const voices = speechService.getVoices();
  useEffect(() => {
    if (!highlightGeminiApiKey || !geminiSettingsRef.current) return;
    const section = geminiSettingsRef.current;
    section.scrollIntoView({ behavior: 'smooth', block: 'center' });
    section.classList.add('settings-gemini-highlight');
    const timeoutId = window.setTimeout(() => section.classList.remove('settings-gemini-highlight'), 3200);
    return () => { window.clearTimeout(timeoutId); section.classList.remove('settings-gemini-highlight'); };
  }, [location.key, highlightGeminiApiKey]);
  const changeTheme = (mode: ThemeMode, event: MouseEvent<HTMLButtonElement>) => {
    if (data.theme === mode) return;
    const update = () => updateSettings({ theme: mode });
    if (!document.startViewTransition) { void update(); return; }
    const bounds = event.currentTarget.getBoundingClientRect();
    document.documentElement.style.setProperty('--theme-origin-x', `${bounds.left + bounds.width / 2}px`);
    document.documentElement.style.setProperty('--theme-origin-y', `${bounds.top + bounds.height / 2}px`);
    void document.startViewTransition(update);
  };
  const notify = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast(message);
    setToastType(type);
  }, []);
  const cloud = useCloudBackup(notify);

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
    if (file.size > MAX_BACKUP_SIZE_BYTES) {
      notify('El respaldo supera el tamaño máximo permitido de 10 MB.', 'error');
      return;
    }
    try {
      let input: unknown;
      try { input = JSON.parse(await file.text()) as unknown; } catch {
        notify('El archivo no contiene un JSON válido.', 'error');
        return;
      }
      const parsed = localBackupSource.previewBackup(input);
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
      <LegalConsentDialog open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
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
          <div className="row-between row-wrap">
            <h4>Tema</h4>
            <div className="day-tabs" role="group" aria-label="Tema">
              {themeOptions.map((option) => (
                <button
                  key={option.id}
                  type="button"
                  className={`day-tab ${data.theme === option.id ? 'active' : ''}`}
                  aria-pressed={data.theme === option.id}
                  disabled={isLoading}
                  onClick={(event) => changeTheme(option.id, event)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
          <div className="row-between settings-color-row">
            <h4>Color</h4>
            <div className="settings-accent-options" role="group" aria-label="Color">
              {ACCENT_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className="btn-secondary settings-accent-option"
                  aria-label={preset.label}
                  aria-pressed={data.accentPreset === preset.id}
                  disabled={isLoading}
                  onClick={() => updateSettings({ accentPreset: preset.id })}
                >
                  <span className="settings-accent-swatch" data-preset={preset.id} aria-hidden="true">
                    {data.accentPreset === preset.id && <Check size={13} />}
                  </span>
                </button>
              ))}
            </div>
          </div>
          <hr className="divider" />
          <div className="row-between">
            <h4>Fuente ({data.fontSize}px)</h4>
            <div className="row-gap">
              <span>a</span>
              <input type="range" min={16} max={60} step={1} value={data.fontSize} className="form-range" onChange={(e) => updateSettings({ fontSize: Number(e.target.value) })} />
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
            <input type="range" min={0.5} max={2} step={0.1} value={data.ttsRate} className="form-range" onChange={(e) => updateSettings({ ttsRate: Number(e.target.value) })} />
          </div>
          <div className="row-between">
            <h4>Voz</h4>
            <select value={data.ttsVoice} disabled={isLoading} className="form-select" onChange={(e) => updateSettings({ ttsVoice: e.target.value })}>
              <option value="">Predeterminada</option>
              {voices.map((v) => <option key={v.voiceURI} value={v.voiceURI}>{v.name}</option>)}
            </select>
          </div>
          <hr className="divider" />
          <div ref={geminiSettingsRef} className="col-gap settings-gemini-setting">
            <div className="row-between">
              <h4>API Gemini (Uriel)</h4>
              <a className="btn-tertiary" href="https://aistudio.google.com/app/apikey" target="_blank" rel="noopener noreferrer">Obtener clave</a>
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
                className="form-select projector-screen-select"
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
          {cloud.isConfigured && (
            <>
              <div className="col-gap">
                <div className="row-between row-wrap">
                  <div className="col-gap">
                    <h4>Cuenta y respaldo en la nube</h4>
                    <p>{cloud.user ? `Conectado como ${cloud.user.email ?? 'usuario Google'}${cloud.lastBackupAt ? ` · Último respaldo: ${new Date(cloud.lastBackupAt).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' })}` : ' · Sin respaldo en la nube aún'}` : 'Opcional: guarda tu respaldo JSON privado (solo texto, sin imágenes) con tu cuenta de Google.'}</p>
                  </div>
                  {!cloud.user && (
                    <button type="button" className="btn-primary" disabled={cloud.busyAction !== null} onClick={() => void cloud.signInWithGoogle()}>
                      <span>{cloud.busyAction === 'auth' ? 'Conectando...' : 'Continuar con Google'}</span>
                    </button>
                  )}
                </div>
                {cloud.user && (
                  <div className="row-between row-wrap">
                    <div className="row-wrap">
                      <button type="button" className="btn-primary" disabled={cloud.busyAction !== null} onClick={() => void cloud.uploadBackup()}>
                        <Upload size={15} /><span>{cloud.busyAction === 'upload' ? 'Subiendo...' : 'Subir respaldo'}</span>
                      </button>
                      <button type="button" className="btn-secondary" disabled={cloud.busyAction !== null} onClick={() => void cloud.restoreBackup()}>
                        <Download size={15} /><span>{cloud.busyAction === 'restore' ? 'Restaurando...' : 'Restaurar respaldo'}</span>
                      </button>
                      <button type="button" className="btn-secondary" disabled={cloud.busyAction !== null} onClick={() => void cloud.signOut()}>
                        <span>Cerrar sesión</span>
                      </button>
                    </div>
                    <button type="button" className="btn-danger-icon row-gap" disabled={cloud.busyAction !== null} onClick={() => setDeleteAccountOpen(true)}>
                      <Trash2 size={15} /><span>Eliminar cuenta</span>
                    </button>
                  </div>
                )}
              </div>
              <hr className="divider" />
            </>
          )}
          <h4>Sistema</h4>
          <div className="system-grid">
            <button type="button" className="btn-secondary system-action" onClick={() => setBgModal(true)}><Image size={24} /><span>Fondo Presentación</span></button>
            <button type="button" className="btn-secondary system-action" onClick={() => setLegalModal('support')}><Info size={24} /><span>Funciones y atajos</span></button>
            <button type="button" className="btn-secondary system-action" onClick={() => setPrivacyOpen(true)}><ShieldCheck size={24} /><span>Privacidad y Términos</span></button>
            <a className="btn-secondary system-action" href={WHATSAPP_SUPPORT_URL} target="_blank" rel="noopener noreferrer"><Send size={24} /><span>Soporte (WhatsApp)</span></a>
            <button type="button" className="btn-secondary system-action" onClick={exportBackup}><Download size={24} /><span>Exportar respaldo</span></button>
            <button type="button" className="btn-secondary system-action" onClick={() => backupInput.current?.click()}><Upload size={24} /><span>Importar respaldo</span></button>
          </div>
        </div>
      </ContainerFormat>
      {deleteAccountOpen && (
        <div className="modal-backdrop" onClick={() => setDeleteAccountOpen(false)}>
          <div className="modal-card" role="dialog" aria-modal="true" aria-labelledby="delete-account-title" onClick={(e) => e.stopPropagation()}>
            <h3 id="delete-account-title">Eliminar cuenta</h3>
            <p>Se eliminará permanentemente tu cuenta y tu respaldo guardado en la nube. Los datos locales de este dispositivo no se borrarán.</p>
            <div className="row-end">
              <button type="button" className="btn-secondary" onClick={() => setDeleteAccountOpen(false)}>Cancelar</button>
              <button type="button" className="btn-danger-icon" disabled={cloud.busyAction === 'delete'} onClick={async () => { await cloud.deleteAccount(); setDeleteAccountOpen(false); }}>
                {cloud.busyAction === 'delete' ? 'Eliminando...' : 'Eliminar cuenta'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
