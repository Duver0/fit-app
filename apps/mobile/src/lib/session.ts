import { client } from './apollo'
import { REFRESH_SESSION_MUTATION } from './graphql'
import { useAuthStore } from '../stores/authStore'

/** Edad a partir de la cual conviene renovar el token (dura 30 días). */
const RENEW_AFTER_MS = 24 * 60 * 60 * 1000

let inFlight = false

/**
 * Renueva el token si tiene más de un día, para que quien usa la app con
 * frecuencia no tenga que volver a iniciar sesión. Si falla por red no pasa
 * nada: el token actual sigue sirviendo y se reintenta en la próxima apertura.
 */
export async function renewSessionIfNeeded(): Promise<void> {
  const { token, tokenObtainedAt } = useAuthStore.getState()
  if (!token || inFlight) return
  if (tokenObtainedAt && Date.now() - tokenObtainedAt < RENEW_AFTER_MS) return

  inFlight = true
  try {
    const { data } = await client.mutate({ mutation: REFRESH_SESSION_MUTATION })
    const newToken = data?.refreshSession?.accessToken
    // Si el usuario cerró sesión mientras tanto, no hay que revivirla.
    if (newToken && useAuthStore.getState().token === token) {
      useAuthStore.getState().setToken(newToken)
    }
  } catch {
    /* El errorLink ya maneja la sesión vencida y los errores de red. */
  } finally {
    inFlight = false
  }
}
