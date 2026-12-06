// Filtro por marca. Dos vistas:
// - "Más frecuentes": las marcas con más productos en esta búsqueda (rápido para lo habitual)
// - "Todas": todas las marcas de la A a la Z, con un buscador (para no esconder a las chicas)
import { useMemo, useState } from 'react';
import { marcasFrecuentes, normalizar, type Marca } from './logica';

interface Props {
  marcas: Marca[];
  marca: string | null;
  onElegir: (clave: string | null) => void;
}

const FRECUENTES = 12;

export function FiltroMarcas({ marcas, marca, onElegir }: Props) {
  const [vista, setVista] = useState<'frecuentes' | 'todas'>('frecuentes');
  const [texto, setTexto] = useState('');
  const pocas = marcas.length <= FRECUENTES + 2;

  const visibles = useMemo(() => {
    if (pocas) return marcas;
    if (vista === 'frecuentes') {
      const top = marcasFrecuentes(marcas, FRECUENTES);
      // Si eligió una marca que no está entre las frecuentes, la mostramos igual
      const elegida = marcas.find((m) => m.clave === marca);
      return elegida && !top.includes(elegida) ? [...top, elegida] : top;
    }
    const t = normalizar(texto.trim());
    return t ? marcas.filter((m) => normalizar(m.nombre).includes(t)) : marcas;
  }, [marcas, marca, vista, texto, pocas]);

  // En "Todas", separamos por letra inicial para encontrar más rápido
  const porLetra = useMemo(() => {
    const grupos: [string, Marca[]][] = [];
    for (const m of visibles) {
      const l = m.clave === 'sin-marca' ? '—' : /[a-z]/i.test(normalizar(m.nombre)[0] ?? '') ? normalizar(m.nombre)[0].toUpperCase() : '#';
      const ultimo = grupos[grupos.length - 1];
      if (ultimo && ultimo[0] === l) ultimo[1].push(m);
      else grupos.push([l, [m]]);
    }
    return grupos;
  }, [visibles]);

  const chip = (m: Marca) => (
    <button
      key={m.clave}
      className={'chip' + (marca === m.clave ? ' activa' : '')}
      onClick={() => onElegir(marca === m.clave ? null : m.clave)}
    >
      {m.nombre} <small>{m.cantidad}</small>
    </button>
  );

  return (
    <div className="filtro-marcas">
      {!pocas && (
        <div className="marcas-vistas" role="tablist" aria-label="Qué marcas ver">
          <button role="tab" aria-selected={vista === 'frecuentes'} className={vista === 'frecuentes' ? 'activa' : ''} onClick={() => setVista('frecuentes')}>
            Más frecuentes
          </button>
          <button role="tab" aria-selected={vista === 'todas'} className={vista === 'todas' ? 'activa' : ''} onClick={() => setVista('todas')}>
            Todas las marcas ({marcas.length}) · A–Z
          </button>
        </div>
      )}
      {!pocas && vista === 'frecuentes' && (
        <p className="nota-chica">Las {FRECUENTES} marcas con más productos en esta búsqueda, de la A a la Z.</p>
      )}
      {!pocas && vista === 'todas' && (
        <input
          type="search"
          className="caja-busqueda caja-marca"
          placeholder="Buscá una marca: Cinzano, La Serenísima…"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
        />
      )}
      <div className="marcas" role="group" aria-label="Filtrar por marca">
        <button className={'chip' + (marca === null ? ' activa' : '')} onClick={() => onElegir(null)}>
          Todas
        </button>
        {(pocas || vista === 'frecuentes') && visibles.map(chip)}
      </div>
      {!pocas && vista === 'todas' && (
        <div className="marcas-letras">
          {porLetra.length === 0 && <p className="nota-chica">No hay marcas con “{texto}” en esta búsqueda.</p>}
          {porLetra.map(([letra, lista]) => (
            <div key={letra} className="marcas-letra">
              <span className="letra" aria-hidden="true">
                {letra}
              </span>
              <div className="marcas">{lista.map(chip)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
