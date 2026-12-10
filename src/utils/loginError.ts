import axios from 'axios';

export function loginError(error: unknown): string {
  if (!axios.isAxiosError(error)) return 'No se pudo iniciar sesión. Intenta nuevamente.';
  if (!error.response) return 'No se pudo conectar con el servidor de FastGo. Comprueba la conexión y vuelve a intentar.';
  const status = error.response.status;
  if (status >= 500) return 'El servidor no está disponible en este momento. Intenta nuevamente.';
  if (status === 429) return 'Demasiados intentos. Intenta nuevamente en unos minutos.';
  const message: unknown = error.response.data?.message;
  if (typeof message === 'string' && /pendiente de aprobación|suspendida|no está activa|no tienes acceso/i.test(message)) return message;
  if (status === 401 || status === 403) return 'Credenciales incorrectas o cuenta sin acceso a este portal.';
  if (status === 400) return 'Revisa el correo y la contraseña ingresados.';
  return 'No se pudo iniciar sesión. Intenta nuevamente.';
}
