// Botón «Instalá Tu Bolsi en tu celular». En Android/Chrome usa el aviso de instalación del navegador;
// en iPhone explica cómo agregarla a la pantalla de inicio (Safari no tiene botón para instalar).
import { useEffect, useState } from 'react';
import { registrar } from './medicion';

interface AvisoInstalacion extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export const estaInstalada = () =>
  window.matchMedia?.('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
const esIphone = () => /iphone|ipad|ipod/i.test(navigator.userAgent);
const CLAVE_OCULTO = 'tubolsi-instalar-oculto-v1';

export function Instalar() {
  const [aviso, setAviso] = useState<AvisoInstalacion | null>(null);
  const [verAyuda, setVerAyuda] = useState(false);
  const [oculto, setOculto] = useState(() => {
    try {
      return localStorage.getItem(CLAVE_OCULTO) === '1';
    } catch {
      return false;
    }
  });
  const [instalada, setInstalada] = useState(estaInstalada);

  useEffect(() => {
    const alAviso = (e: Event) => {
      e.preventDefault();
      setAviso(e as AvisoInstalacion);
    };
    const alInstalar = () => {
      setInstalada(true);
      registrar('instalada');
    };
    window.addEventListener('beforeinstallprompt', alAviso);
    window.addEventListener('appinstalled', alInstalar);
    return () => {
      window.removeEventListener('beforeinstallprompt', alAviso);
      window.removeEventListener('appinstalled', alInstalar);
    };
  }, []);

  if (instalada || oculto || (!aviso && !esIphone())) return null;

  const enCelular = window.matchMedia?.('(pointer: coarse)').matches ?? true;
  const instalar = async () => {
    registrar('instalar', { como: aviso ? 'boton' : 'iphone' });
    if (aviso) {
      await aviso.prompt();
      const { outcome } = await aviso.userChoice;
      if (outcome === 'accepted') setInstalada(true);
      setAviso(null);
    } else setVerAyuda((v) => !v);
  };
  const cerrar = () => {
    setOculto(true);
    try {
      localStorage.setItem(CLAVE_OCULTO, '1');
    } catch {
      /* sin almacenamiento */
    }
  };

  return (
    <div className="instalar">
      <div className="instalar-fila">
        <img src="/marca/tubolsi-192.png" alt="" width={40} height={40} />
        <button className="instalar-boton" onClick={instalar}>
          <b>Instalá Tu Bolsi en tu {enCelular ? 'celular' : 'compu'}</b>
          <small>{enCelular ? 'Queda en tu pantalla de inicio, como una app.' : 'Se abre en su propia ventana, como un programa.'} Gratis.</small>
        </button>
        <button className="instalar-cerrar" onClick={cerrar} aria-label="Ocultar">
          ✕
        </button>
      </div>
      {verAyuda && (
        <ol className="instalar-ayuda">
          <li>
            Abrí tubolsi.ar en <b>Safari</b>.
          </li>
          <li>
            Tocá el botón <b>Compartir</b> (el cuadradito con la flecha para arriba).
          </li>
          <li>
            Elegí <b>«Agregar a inicio»</b> y tocá <b>Agregar</b>.
          </li>
        </ol>
      )}
    </div>
  );
}
