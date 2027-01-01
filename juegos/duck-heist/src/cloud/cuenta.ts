// Lo que los menús necesitan saber de la cuenta. AccountGate pone los datos; Ajustes y la
// guarida los muestran. Fuera de AccountGate (o sin nube) vale null.
import { createContext, useContext } from 'react';
export interface Cuenta {
  estado: 'cuenta' | 'invitado' | 'sin-conexion';
  nombre: string;
  correo: string;
  mensaje: string;
  ocupado: boolean;
  sincronizar(): void;
  cerrarSesion(): void;
  crearCuenta(): void;
  entrar(): void;
  /** Solo si Google está prendido en la nube. */
  google?: () => void;
}
export const CuentaContexto = createContext<Cuenta | null>(null);
export const useCuenta = () => useContext(CuentaContexto);
