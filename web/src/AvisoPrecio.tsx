// Formulario "¿Fuiste y era otro precio?": la persona avisa que en el local (o en la web)
// el precio no era el que mostramos, que no había stock, etc. Se guarda en Supabase.
import { useState } from 'react';
import type { Modo, Producto, Supermercado } from './tipos';
import { gondolaCerca, pesos, precioSegun, preciosOrdenados, type Cercania } from './logica';
import { explicarError, mandarAviso, type MotivoAviso } from './supabase';

interface Props {
  producto: Producto;
  supers: Map<string, Supermercado>;
  modo: Modo;
  cerca: Cercania | null;
  elegido: string | null;
  onCerrar: () => void;
  onEnviado: () => void;
}

const MOTIVOS: { id: MotivoAviso; texto: string }[] = [
  { id: 'precio_distinto', texto: 'El precio era otro' },
  { id: 'sin_stock', texto: 'No había stock' },
  { id: 'no_lo_venden', texto: 'No lo venden ahí' },
  { id: 'otro', texto: 'Otra cosa' },
];

export function AvisoPrecio({ producto, supers, modo, cerca, elegido, onCerrar, onEnviado }: Props) {
  const filas = preciosOrdenados(producto, modo, cerca);
  const [superId, setSuperId] = useState(
    elegido && producto.precios[elegido] ? elegido : (filas.find((f) => f.precio !== null) ?? filas[0])?.superId ?? '',
  );
  const [motivo, setMotivo] = useState<MotivoAviso>('precio_distinto');
  const [precio, setPrecio] = useState('');
  const [comentario, setComentario] = useState('');
  const [estado, setEstado] = useState<'editando' | 'enviando' | 'listo'>('editando');
  const [error, setError] = useState<string | null>(null);

  const info = producto.precios[superId];
  const mostrado = precioSegun(info, modo, cerca);
  const deSucursal = modo === 'gondola' ? gondolaCerca(info?.gondola, cerca) : null;
  const sucursal = deSucursal ? cerca!.sucursales[deSucursal.sucursal] : null;

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    const visto = parseFloat(precio.replace(/\./g, '').replace(',', '.'));
    if (motivo === 'precio_distinto' && !(visto > 0)) {
      setError('Escribí el precio que viste.');
      return;
    }
    setEstado('enviando');
    setError(null);
    try {
      await mandarAviso({
        ean: producto.ean,
        super_id: superId,
        sucursal: sucursal ? `${sucursal.direccion}, ${sucursal.localidad}` : null,
        modo,
        motivo,
        precio_mostrado: mostrado,
        precio_visto: motivo === 'precio_distinto' ? visto : null,
        comentario: comentario.trim() || null,
      });
      setEstado('listo');
      onEnviado();
    } catch (err) {
      setEstado('editando');
      setError(explicarError((err as Error).message));
    }
  };

  if (estado === 'listo') {
    return (
      <div className="aviso-form listo">
        <p>
          <b>¡Gracias por avisar!</b> Lo vamos a revisar, y le sirve a otras personas que buscan este producto.
        </p>
        <button className="enlace" onClick={onCerrar}>
          Cerrar
        </button>
      </div>
    );
  }

  return (
    <form className="aviso-form" onSubmit={enviar}>
      <p className="aviso-titulo">
        <b>¿{modo === 'gondola' ? 'Fuiste al local' : 'Entraste a la web'} y no era así?</b> Avisanos.
      </p>
      <label>
        Supermercado
        <select value={superId} onChange={(e) => setSuperId(e.target.value)}>
          {filas.map((f) => (
            <option key={f.superId} value={f.superId}>
              {supers.get(f.superId)?.nombre ?? f.superId}
              {f.precio !== null ? ` (acá figura ${pesos(f.precio)})` : ''}
            </option>
          ))}
        </select>
      </label>
      {sucursal && <p className="nota-chica">Sucursal: {sucursal.direccion}, {sucursal.localidad}</p>}
      <fieldset className="aviso-motivos">
        <legend>¿Qué pasó?</legend>
        {MOTIVOS.map((m) => (
          <label key={m.id} className={'chip' + (motivo === m.id ? ' activa' : '')}>
            <input type="radio" name="motivo" value={m.id} checked={motivo === m.id} onChange={() => setMotivo(m.id)} />
            {m.texto}
          </label>
        ))}
      </fieldset>
      {motivo === 'precio_distinto' && (
        <label>
          ¿A cuánto estaba?
          <input
            className="caja-busqueda"
            inputMode="decimal"
            placeholder="Ej: 4500"
            value={precio}
            onChange={(e) => setPrecio(e.target.value)}
          />
        </label>
      )}
      <label>
        Comentario (opcional)
        <input
          className="caja-busqueda"
          maxLength={500}
          placeholder="Ej: el cartel decía otra cosa, era con tarjeta…"
          value={comentario}
          onChange={(e) => setComentario(e.target.value)}
        />
      </label>
      {error && <p className="cuenta-error">{error}</p>}
      <div className="aviso-botones">
        <button className="boton principal" type="submit" disabled={estado === 'enviando'}>
          {estado === 'enviando' ? 'Enviando…' : 'Enviar aviso'}
        </button>
        <button className="enlace" type="button" onClick={onCerrar}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
