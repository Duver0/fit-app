import { ApolloClient, InMemoryCache, createHttpLink, from } from '@apollo/client'
import { onError } from '@apollo/client/link/error'
import { setContext } from '@apollo/client/link/context'
import { useAuthStore } from '../stores/authStore'
import { useUIStore } from '../stores/uiStore'

// Apunta a la función serverless de Vercel (sobrescribible con EXPO_PUBLIC_API_URL).
const API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://fit-app-lake-gamma.vercel.app/graphql'

// ---------------------------------------------------------------------------
// HTTP link (queries & mutations)
// ---------------------------------------------------------------------------
const httpLink = createHttpLink({ uri: API_URL })

// ---------------------------------------------------------------------------
// Auth link — attaches JWT to every HTTP request
// ---------------------------------------------------------------------------
const authLink = setContext((_, { headers }) => {
  const token = useAuthStore.getState().token
  return {
    headers: {
      ...headers,
      authorization: token ? `Bearer ${token}` : '',
    },
  }
})

// ---------------------------------------------------------------------------
// Sesión vencida — el backend responde UNAUTHENTICATED (o HTTP 401). Se cierra
// la sesión local y (app)/_layout redirige solo al login.
// ---------------------------------------------------------------------------
function isSessionExpired(
  graphQLErrors?: ReadonlyArray<{ extensions?: Record<string, unknown> }>,
  networkError?: unknown,
) {
  return (
    !!graphQLErrors?.some((e) => e.extensions?.code === 'UNAUTHENTICATED') ||
    (networkError as { statusCode?: number } | null | undefined)?.statusCode === 401
  )
}

function handleSessionExpired(sentAuthorization?: string) {
  const { token, clearAuth } = useAuthStore.getState()
  // Solo cuenta si el token rechazado sigue siendo el actual: así se ignoran
  // un login con clave incorrecta (sin token), las respuestas atrasadas de una
  // sesión anterior y los rechazos repetidos de varias consultas en paralelo.
  if (!token || sentAuthorization !== `Bearer ${token}`) return
  clearAuth()
  useUIStore.getState().addToast({
    message: 'Tu sesión venció. Inicia sesión de nuevo.',
    type: 'info',
  })
}

// ---------------------------------------------------------------------------
// Error link — solo para errores de red (los GraphQL los maneja cada
// componente con toast). Los errores de red no siempre lanzan excepción
// en el componente, así que ésta es la única forma de atraparlos.
// Se hace "debounce" del toast para que un backend caído no inunde la UI
// con decenas de toasts idénticos.
// ---------------------------------------------------------------------------
let lastNetworkToastAt = 0
const errorLink = onError(({ graphQLErrors, networkError, operation }) => {
  if (isSessionExpired(graphQLErrors, networkError)) {
    handleSessionExpired(operation.getContext().headers?.authorization)
    return
  }
  if (networkError) {
    const now = Date.now()
    if (now - lastNetworkToastAt > 5000) {
      lastNetworkToastAt = now
      useUIStore.getState().addToast({
        message:
          'Error de conexión. Revisá tu internet e intentá de nuevo.',
        type: 'error',
      })
    }
  }
})

export const client = new ApolloClient({
  link: from([errorLink, authLink, httpLink]),
  cache: new InMemoryCache(),
  defaultOptions: {
    watchQuery: {
      fetchPolicy: 'cache-and-network',
      // No consultar al servidor mientras la pestaña/PWA está en segundo plano.
      skipPollAttempt: () => typeof document !== 'undefined' && document.hidden === true,
    },
  },
})

// Al cerrar sesión (manual o por vencimiento) se borra la caché, para que otra
// cuenta en el mismo dispositivo no vea datos de la anterior.
useAuthStore.subscribe((state, prev) => {
  if (prev.token && !state.token) client.clearStore().catch(() => {})
})
