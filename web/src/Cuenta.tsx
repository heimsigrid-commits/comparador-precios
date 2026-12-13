// Pantalla "Mi cuenta": crear cuenta, ingresar y salir.
// Con cuenta, la lista, la ubicación y el modo de compra se guardan en Supabase
// y aparecen en cualquier celular o compu donde ingreses.
import { useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { explicarError, supabase, type Alerta } from './supabase';
import type { Zona } from './tipos';
import { registrar } from './medicion';
import { pesos } from './logica';
import { IconoCampana } from './Iconos';

interface Props {
  sesion: Session | null;
  estadoGuardado: 'guardado' | 'guardando' | 'error' | null;
  onCerrar: () => void;
  alertas: Alerta[];
  alertaPendiente: string | null; // tocó la campanita sin cuenta: nombre del producto o búsqueda
  onBorrarAlerta: (id: string) => void;
  zonas: Zona[];
}

export function Cuenta({ sesion, estadoGuardado, onCerrar, alertas, alertaPendiente, onBorrarAlerta, zonas }: Props) {
  const [accion, setAccion] = useState<'ingresar' | 'registrarse'>(alertaPendiente ? 'registrarse' : 'ingresar');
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
    if (!error && accion === 'registrarse') registrar('registro');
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
        <button className="volver" onClick={onCerrar}>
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
        <h3 className="cuenta-subtitulo">Tus avisos de precio</h3>
        {alertas.length === 0 ? (
          <p className="detalle">
            Todavía no seguís ningún producto. Tocá la campanita <IconoCampana tamano={18} /> en un producto (o «Avisame si
            baja» en una búsqueda) y te mandamos un mail a {sesion.user.email} cuando baje de precio.
          </p>
        ) : (
          <ul className="alertas-lista">
            {alertas.map((a) => (
              <li key={a.id}>
                <IconoCampana tamano={22} activa />
                <span>
                  {a.tipo === 'busqueda' ? `Búsqueda «${a.nombre}»` : a.nombre}
                  <small>
                    {zonas.find((z) => z.id === a.zona)?.nombre ?? a.zona} · {a.modo === 'gondola' ? 'en el súper' : 'online'}
                    {a.precio_referencia ? ` · cuando lo pediste: ${pesos(a.precio_referencia)}` : ''}
                  </small>
                </span>
                <button className="enlace" onClick={() => onBorrarAlerta(a.id)}>
                  Dejar de seguir
                </button>
              </li>
            ))}
          </ul>
        )}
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
      <button className="volver" onClick={onCerrar}>
        ← Volver
      </button>
      <h2>{accion === 'ingresar' ? 'Ingresá a tu cuenta' : 'Creá tu cuenta'}</h2>
      {alertaPendiente && (
        <p className="aviso-cuenta">
          <IconoCampana tamano={18} activa /> Para avisarte por mail si baja <b>{alertaPendiente}</b>, necesitamos tu
          mail: creá tu cuenta (o ingresá) y el aviso queda guardado.
        </p>
      )}
      <p className="detalle">
        Es gratis. Con una cuenta te avisamos por mail cuando baja el precio de lo que seguís, y tu bolsi queda guardada
        en todos tus dispositivos. Para comparar no hace falta: podés usar todo sin cuenta.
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
