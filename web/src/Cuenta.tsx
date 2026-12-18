// Pantalla "Mi cuenta": crear cuenta, ingresar y salir.
// Con cuenta, la lista, la ubicación y el modo de compra se guardan en Supabase
// y aparecen en cualquier celular o compu donde ingreses.
import { useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { explicarError, supabase, type Alerta } from "./supabase";
import type { Zona } from "./tipos";
import { registrar } from "./medicion";
import { pesos } from "./logica";
import { IconoCampana } from "./Iconos";

interface Props {
  sesion: Session | null;
  estadoGuardado: "guardado" | "guardando" | "error" | null;
  onCerrar: () => void;
  alertas: Alerta[];
  alertaPendiente: string | null; // tocó la campanita sin cuenta: nombre del producto o búsqueda
  onBorrarAlerta: (id: string) => void;
  zonas: Zona[];
  recuperando: boolean; // entró desde el mail "olvidé mi contraseña"
  onClaveCambiada: () => void;
}

export function Cuenta({
  sesion,
  estadoGuardado,
  onCerrar,
  alertas,
  alertaPendiente,
  onBorrarAlerta,
  zonas,
  recuperando,
  onClaveCambiada,
}: Props) {
  const [accion, setAccion] = useState<"ingresar" | "registrarse" | "olvide">(
    alertaPendiente ? "registrarse" : "ingresar",
  );
  const [mail, setMail] = useState("");
  const [clave, setClave] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState<{
    tipo: "error" | "ok";
    texto: string;
  } | null>(null);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setMensaje(null);
    const volverA = window.location.origin;
    if (accion === "olvide") {
      const { error } = await supabase.auth.resetPasswordForEmail(mail.trim(), {
        redirectTo: volverA,
      });
      setEnviando(false);
      setMensaje(
        error
          ? { tipo: "error", texto: explicarError(error.message) }
          : {
              tipo: "ok",
              texto:
                "Si hay una cuenta con ese mail, te mandamos un enlace para elegir una contraseña nueva. Revisá también el correo no deseado.",
            },
      );
      return;
    }
    const credenciales = { email: mail.trim(), password: clave };
    const { data, error } =
      accion === "ingresar"
        ? await supabase.auth.signInWithPassword(credenciales)
        : await supabase.auth.signUp({
            ...credenciales,
            options: { emailRedirectTo: volverA },
          });
    setEnviando(false);
    if (!error && accion === "registrarse") registrar("registro");
    if (error) {
      setMensaje({ tipo: "error", texto: explicarError(error.message) });
    } else if (accion === "registrarse" && !data.session) {
      setMensaje({
        tipo: "ok",
        texto: `Te mandamos un mail a ${mail.trim()} para confirmar tu cuenta. Tocá el enlace del mail y listo (revisá también el correo no deseado).`,
      });
    } else {
      setClave("");
    }
  };

  const cambiarClave = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnviando(true);
    setMensaje(null);
    const { error } = await supabase.auth.updateUser({ password: clave });
    setEnviando(false);
    if (error)
      return setMensaje({ tipo: "error", texto: explicarError(error.message) });
    setClave("");
    setMensaje({ tipo: "ok", texto: "Listo, ya cambiaste tu contraseña." });
    onClaveCambiada();
  };

  if (sesion && recuperando) {
    return (
      <section className="cuenta">
        <h2>Elegí tu contraseña nueva</h2>
        <p className="detalle">Para la cuenta {sesion.user.email}.</p>
        <form className="cuenta-formulario" onSubmit={cambiarClave}>
          <label>
            Contraseña nueva
            <input
              type="password"
              className="caja-busqueda"
              autoComplete="new-password"
              minLength={6}
              required
              value={clave}
              onChange={(e) => setClave(e.target.value)}
            />
            <small>Al menos 6 caracteres.</small>
          </label>
          {mensaje && (
            <p
              className={
                mensaje.tipo === "error" ? "cuenta-error" : "cuenta-ok"
              }
            >
              {mensaje.texto}
            </p>
          )}
          <button className="boton principal" type="submit" disabled={enviando}>
            {enviando ? "Un momento…" : "Guardar contraseña"}
          </button>
        </form>
      </section>
    );
  }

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
          Tu bolsi, tu ubicación y cómo comprás se guardan en tu cuenta: los vas
          a ver en cualquier celular o compu donde ingreses.
          {estadoGuardado === "guardando" && " Guardando…"}
          {estadoGuardado === "guardado" && " Todo guardado."}
          {estadoGuardado === "error" &&
            " No se pudo guardar el último cambio (¿sin conexión?): lo volvemos a intentar."}
        </p>
        <h3 className="cuenta-subtitulo">Tus avisos de precio</h3>
        {alertas.length === 0 ? (
          <p className="detalle">
            Todavía no seguís ningún producto. Tocá la campanita{" "}
            <IconoCampana tamano={18} /> en un producto (o «Avisame si baja» en
            una búsqueda) y te mandamos un mail a {sesion.user.email} cuando
            baje de precio.
          </p>
        ) : (
          <ul className="alertas-lista">
            {alertas.map((a) => (
              <li key={a.id}>
                <IconoCampana tamano={22} activa />
                <span>
                  {a.tipo === "busqueda" ? `Búsqueda «${a.nombre}»` : a.nombre}
                  <small>
                    {zonas.find((z) => z.id === a.zona)?.nombre ?? a.zona} ·{" "}
                    {a.modo === "gondola" ? "en el súper" : "online"}
                    {a.precio_referencia
                      ? ` · cuando lo pediste: ${pesos(a.precio_referencia)}`
                      : ""}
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
      <h2>
        {accion === "ingresar"
          ? "Ingresá a tu cuenta"
          : accion === "olvide"
            ? "¿Te olvidaste la contraseña?"
            : "Creá tu cuenta"}
      </h2>
      {alertaPendiente && (
        <p className="aviso-cuenta">
          <IconoCampana tamano={18} activa /> Para avisarte por mail si baja{" "}
          <b>{alertaPendiente}</b>, necesitamos tu mail: creá tu cuenta (o
          ingresá) y el aviso queda guardado.
        </p>
      )}
      {accion !== "olvide" && (
        <>
          <p className="detalle">
            Es gratis. Con una cuenta te avisamos por mail cuando baja el precio
            de lo que seguís, y tu bolsi queda guardada en todos tus
            dispositivos. Para comparar no hace falta: podés usar todo sin
            cuenta.
          </p>

          <div className="modo-opciones cuenta-pestanas" role="tablist">
            <button
              role="tab"
              aria-selected={accion === "ingresar"}
              className={accion === "ingresar" ? "activa" : ""}
              onClick={() => setAccion("ingresar")}
            >
              Ingresar
            </button>
            <button
              role="tab"
              aria-selected={accion === "registrarse"}
              className={accion === "registrarse" ? "activa" : ""}
              onClick={() => setAccion("registrarse")}
            >
              Crear cuenta
            </button>
          </div>
        </>
      )}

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
        {accion !== "olvide" && (
          <label>
            Contraseña
            <input
              type="password"
              className="caja-busqueda"
              autoComplete={
                accion === "ingresar" ? "current-password" : "new-password"
              }
              minLength={6}
              required
              value={clave}
              onChange={(e) => setClave(e.target.value)}
            />
            {accion === "registrarse" && <small>Al menos 6 caracteres.</small>}
          </label>
        )}
        {accion === "olvide" && (
          <p className="detalle">
            Escribí el mail de tu cuenta y te mandamos un enlace para elegir una
            contraseña nueva.
          </p>
        )}
        {mensaje && (
          <p
            className={mensaje.tipo === "error" ? "cuenta-error" : "cuenta-ok"}
          >
            {mensaje.texto}
          </p>
        )}
        <button className="boton principal" type="submit" disabled={enviando}>
          {enviando
            ? "Un momento…"
            : accion === "ingresar"
              ? "Ingresar"
              : accion === "olvide"
                ? "Mandame el enlace"
                : "Crear cuenta"}
        </button>
      </form>
      {accion === "ingresar" && (
        <button
          className="enlace olvide"
          onClick={() => {
            setAccion("olvide");
            setMensaje(null);
          }}
        >
          ¿Te olvidaste la contraseña?
        </button>
      )}
      {accion === "olvide" && (
        <button
          className="enlace olvide"
          onClick={() => {
            setAccion("ingresar");
            setMensaje(null);
          }}
        >
          ← Volver a ingresar
        </button>
      )}
      {accion === "registrarse" && (
        <p className="nota">
          Tu bolsi y tu ubicación de este dispositivo se suman a tu cuenta
          nueva.
        </p>
      )}
    </section>
  );
}
