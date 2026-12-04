// Pantalla "Mi cuenta": crear cuenta, ingresar y salir.
// Con cuenta, la lista, la ubicación y el modo de compra se guardan en Supabase
// y aparecen en cualquier celular o compu donde ingreses.
import { useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { explicarError, supabase } from './supabase';

interface Props {
  sesion: Session | null;
  estadoGuardado: 'guardado' | 'guardando' | 'error' | null;
  onCerrar: () => void;
}

export function Cuenta({ sesion, estadoGuardado, onCerrar }: Props) {
  const [accion, setAccion] = useState<'ingresar' | 'registrarse'>('ingresar');
  const [mail, setMail] = useState('');
  const [clave, setClave] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: 'error' | 'ok'; texto: string } | null>(null);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setMensaje(null);
    const credenciales = { email: mail.trim(), password: clave };
    const { data, error } =
      accion === 'ingresar'
        ? await supabase.auth.signInWithPassword(credenciales)
        : await supabase.auth.signUp(credenciales);
    setEnviando(false);
    if (error) {
      setMensaje({ tipo: 'error', texto: explicarError(error.message) });
    } else if (accion === 'registrarse' && !data.session) {
      setMensaje({ tipo: 'ok', texto: 'Te mandamos un mail para confirmar tu cuenta. Abrilo y después ingresá.' });
    } else {
      setClave('');
    }
  };

  if (sesion) {
    return (
      <section className="cuenta">
        <button className="enlace volver" onClick={onCerrar}>
          ← Volver
        </button>
        <h2>Mi cuenta</h2>
        <p>
          Ingresaste como <b>{sesion.user.email}</b>.
        </p>
        <p className="detalle">
          Tu bolsi, tu ubicación y cómo comprás se guardan en tu cuenta: los vas a ver en cualquier celular o compu donde
          ingreses.
          {estadoGuardado === 'guardando' && ' Guardando…'}
          {estadoGuardado === 'guardado' && ' Todo guardado.'}
          {estadoGuardado === 'error' && ' No se pudo guardar el último cambio (¿sin conexión?): lo volvemos a intentar.'}
        </p>
        <div className="cuenta-botones">
          <button className="boton principal" onClick={onCerrar}>
            Volver a buscar
          </button>
          <button className="boton" onClick={() => supabase.auth.signOut()}>
            Salir de mi cuenta
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="cuenta">
      <button className="enlace volver" onClick={onCerrar}>
        ← Volver
      </button>
      <h2>{accion === 'ingresar' ? 'Ingresá a tu cuenta' : 'Creá tu cuenta'}</h2>
      <p className="detalle">
        Es gratis. Con una cuenta tu bolsi y tu ubicación quedan guardadas y las ves en todos tus dispositivos. Sin cuenta
        podés usar todo igual: se guarda solo en este dispositivo.
      </p>

      <div className="modo-opciones cuenta-pestanas" role="tablist">
        <button
          role="tab"
          aria-selected={accion === 'ingresar'}
          className={accion === 'ingresar' ? 'activa' : ''}
          onClick={() => setAccion('ingresar')}
        >
          Ingresar
        </button>
        <button
          role="tab"
          aria-selected={accion === 'registrarse'}
          className={accion === 'registrarse' ? 'activa' : ''}
          onClick={() => setAccion('registrarse')}
        >
          Crear cuenta
        </button>
      </div>

      <form className="cuenta-formulario" onSubmit={enviar}>
        <label>
          Mail
          <input
            type="email"
            className="caja-busqueda"
            autoComplete="email"
            required
            value={mail}
            onChange={(e) => setMail(e.target.value)}
          />
        </label>
        <label>
          Contraseña
          <input
            type="password"
            className="caja-busqueda"
            autoComplete={accion === 'ingresar' ? 'current-password' : 'new-password'}
            minLength={6}
            required
            value={clave}
            onChange={(e) => setClave(e.target.value)}
          />
          {accion === 'registrarse' && <small>Al menos 6 caracteres.</small>}
        </label>
        {mensaje && <p className={mensaje.tipo === 'error' ? 'cuenta-error' : 'cuenta-ok'}>{mensaje.texto}</p>}
        <button className="boton principal" type="submit" disabled={enviando}>
          {enviando ? 'Un momento…' : accion === 'ingresar' ? 'Ingresar' : 'Crear cuenta'}
        </button>
      </form>
      {accion === 'registrarse' && (
        <p className="nota">Tu bolsi y tu ubicación de este dispositivo se suman a tu cuenta nueva.</p>
      )}
    </section>
  );
}
