// "¿Falta tu supermercado?" y otras sugerencias. Se guardan en Supabase (tabla "sugerencias")
// y se revisan desde el panel de Supabase; si la persona deja su mail, se le puede responder.
import { useState } from 'react';
import { explicarError, mandarSugerencia, type Sugerencia } from './supabase';

interface Props {
  onVolver: () => void;
}

const TIPOS: { id: Sugerencia['tipo']; texto: string }[] = [
  { id: 'supermercado', texto: 'Falta un supermercado' },
  { id: 'producto', texto: 'Falta un producto' },
  { id: 'error', texto: 'Encontré un error' },
  { id: 'otro', texto: 'Otra idea' },
];

export function Sugerir({ onVolver }: Props) {
  const [tipo, setTipo] = useState<Sugerencia['tipo']>('supermercado');
  const [supermercado, setSupermercado] = useState('');
  const [zona, setZona] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [contacto, setContacto] = useState('');
  const [estado, setEstado] = useState<'editando' | 'enviando' | 'listo'>('editando');
  const [error, setError] = useState<string | null>(null);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const texto = mensaje.trim() || (tipo === 'supermercado' && supermercado.trim() ? `Sumar ${supermercado.trim()}` : '');
    if (texto.length < 3) {
      setError('Contanos un poco más en el mensaje.');
      return;
    }
    setEstado('enviando');
    setError(null);
    try {
      await mandarSugerencia({
        tipo,
        supermercado: supermercado.trim() || null,
        zona: zona.trim() || null,
        mensaje: texto,
        contacto: contacto.trim() || null,
      });
      setEstado('listo');
    } catch (err) {
      setEstado('editando');
      setError(explicarError((err as Error).message));
    }
  };

  return (
    <section className="cuenta sugerir">
      <button className="volver" onClick={onVolver}>
        ← Volver
      </button>
      {estado === 'listo' ? (
        <>
          <h2>¡Gracias!</h2>
          <p>
            Recibimos tu mensaje. Lo vamos a revisar
            {contacto.trim() ? ' y te escribimos al mail que dejaste.' : '.'}
          </p>
          <button className="boton principal" onClick={onVolver}>
            Volver a buscar
          </button>
        </>
      ) : (
        <>
          <h2>¿Falta tu supermercado?</h2>
          <p className="detalle">Contanos qué supermercado te gustaría comparar, o cualquier error o idea.</p>
          <div className="criterio">
            <p>
              <b>¿Qué supermercados podemos sumar?</b> Solo los que <b>publican sus precios</b>, porque los juntamos
              automáticamente todos los días:
            </p>
            <ul>
              <li>los que tienen <b>tienda online con precios</b> (para el precio online), o</li>
              <li>
                los que informan a <b>Precios Claros</b>, el sistema oficial de precios en el súper (lo hacen las cadenas
                grandes).
              </li>
            </ul>
            <p>
              Los almacenes, autoservicios y supermercados chinos de barrio en general no publican sus precios en ningún
              lado, así que por ahora <b>no los podemos comparar</b>, aunque nos encantaría. Si conocés uno que sí tenga
              precios en su web, contanos cuál.
            </p>
          </div>
          <p className="detalle">Lo leemos todo.</p>
          <form className="cuenta-formulario" onSubmit={enviar}>
            <div className="marcas" role="radiogroup" aria-label="Tipo de mensaje">
              {TIPOS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={tipo === t.id}
                  className={'chip' + (tipo === t.id ? ' activa' : '')}
                  onClick={() => setTipo(t.id)}
                >
                  {t.texto}
                </button>
              ))}
            </div>
            {tipo === 'supermercado' && (
              <>
                <label>
                  ¿Qué supermercado?
                  <input
                    className="caja-busqueda"
                    maxLength={100}
                    placeholder="Ej: Supermercado Toledo"
                    value={supermercado}
                    onChange={(e) => setSupermercado(e.target.value)}
                  />
                </label>
                <label>
                  ¿En qué barrio o zona?
                  <input
                    className="caja-busqueda"
                    maxLength={100}
                    placeholder="Ej: City Bell, calle 13 y 470"
                    value={zona}
                    onChange={(e) => setZona(e.target.value)}
                  />
                </label>
              </>
            )}
            <label>
              Mensaje{tipo === 'supermercado' ? ' (opcional)' : ''}
              <textarea
                className="caja-busqueda"
                rows={4}
                maxLength={1000}
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value)}
              />
            </label>
            <label>
              Tu mail (opcional, solo si querés que te respondamos)
              <input
                type="email"
                className="caja-busqueda"
                maxLength={200}
                autoComplete="email"
                value={contacto}
                onChange={(e) => setContacto(e.target.value)}
              />
            </label>
            {error && <p className="cuenta-error">{error}</p>}
            <button className="boton principal" type="submit" disabled={estado === 'enviando'}>
              {estado === 'enviando' ? 'Enviando…' : 'Enviar'}
            </button>
          </form>
        </>
      )}
    </section>
  );
}
