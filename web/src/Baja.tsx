// Pantalla para dejar de recibir avisos de precio, desde el enlace del mail (?baja=código, &todos=1 para todos).
// Pide confirmar con un botón: así los programas que revisan los enlaces de los mails no dan de baja a nadie solos.
import { useEffect, useState } from 'react';
import { supabase } from './supabase';

export function Baja({ token, todos, onVolver }: { token: string; todos: boolean; onVolver: () => void }) {
  const [aviso, setAviso] = useState<{ nombre: string; total: number } | null | 'cargando'>('cargando');
  const [estado, setEstado] = useState<'pregunta' | 'enviando' | 'listo' | 'error'>('pregunta');
  const [borrados, setBorrados] = useState(0);

  useEffect(() => {
    supabase
      .rpc('ver_baja', { token })
      .then(({ data, error }) => setAviso(!error && data?.[0] ? { nombre: data[0].nombre, total: data[0].total } : null));
  }, [token]);

  const confirmar = async (todosLosAvisos: boolean) => {
    setEstado('enviando');
    const { data, error } = await supabase.rpc('dar_de_baja', { token, todos: todosLosAvisos });
    if (error) return setEstado('error');
    setBorrados(data ?? 0);
    setEstado('listo');
  };

  return (
    <section className="cuenta sugerir">
      <button className="volver" onClick={onVolver}>
        ← Volver
      </button>
      {estado === 'listo' ? (
        <>
          <h2>Listo, ya no te vamos a escribir</h2>
          <p>
            {borrados === 1 ? 'Borramos ese aviso.' : `Borramos tus ${borrados} avisos.`} Si algún día querés volver a
            seguir un precio, tocá la campanita en el producto.
          </p>
          <button className="boton principal" onClick={onVolver}>
            Volver a buscar
          </button>
        </>
      ) : aviso === 'cargando' ? (
        <p>Cargando…</p>
      ) : aviso === null ? (
        <>
          <h2>Ya no tenés este aviso</h2>
          <p>Puede que ya te hayas dado de baja antes. No te vamos a mandar más mails por este aviso.</p>
          <button className="boton principal" onClick={onVolver}>
            Volver a buscar
          </button>
        </>
      ) : (
        <>
          <h2>Dejar de recibir avisos</h2>
          {todos || aviso.total <= 1 ? (
            <p>
              Vas a dejar de recibir {aviso.total === 1 ? 'el aviso' : `todos tus avisos de precio (${aviso.total})`}
              {aviso.total === 1 ? <> de «{aviso.nombre}»</> : null}.
            </p>
          ) : (
            <p>
              Vas a dejar de seguir «{aviso.nombre}». Tenés {aviso.total} avisos en total.
            </p>
          )}
          <div className="baja-botones">
            <button className="boton principal" disabled={estado === 'enviando'} onClick={() => confirmar(todos)}>
              {todos && aviso.total > 1 ? 'Sí, dar de baja todos' : 'Sí, dar de baja'}
            </button>
            {!todos && aviso.total > 1 && (
              <button className="boton" disabled={estado === 'enviando'} onClick={() => confirmar(true)}>
                Dar de baja todos mis avisos
              </button>
            )}
          </div>
          {estado === 'error' && <p className="error">No pudimos darte de baja. Probá de nuevo en un rato.</p>}
          <p className="detalle">También podés manejar tus avisos desde Ingresar → Tus avisos de precio.</p>
        </>
      )}
    </section>
  );
}
