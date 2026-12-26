import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ME_QUERY, LOGIN_MUTATION } from '../../src/lib/graphql'
import { client } from '../../src/lib/apollo'
import { renewSessionIfNeeded } from '../../src/lib/session'
import { useAuthStore, type User } from '../../src/stores/authStore'
import { useUIStore } from '../../src/stores/uiStore'

const user: User = { id: 'u1', email: 'a@b.co', name: 'Ana', role: 'USER' }
const DAY = 24 * 60 * 60 * 1000

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
const unauthenticated = () =>
  reply({ data: null, errors: [{ message: 'Unauthorized', extensions: { code: 'UNAUTHENTICATED' } }] })
const queryMe = () => client.query({ query: ME_QUERY, fetchPolicy: 'network-only' })

describe('sesión', () => {
  const fetchMock = vi.fn()

  beforeEach(async () => {
    vi.stubGlobal('fetch', fetchMock)
    fetchMock.mockReset()
    useAuthStore.setState({ token: null, tokenObtainedAt: null, user: null, isAuthenticated: false })
    useUIStore.setState({ toasts: [] })
    await client.clearStore()
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('cierra la sesión una sola vez aunque fallen varias consultas', async () => {
    useAuthStore.getState().setAuth('vencido', user)
    fetchMock.mockImplementation(async () => unauthenticated())
    await Promise.allSettled([
      queryMe(),
      client.query({ query: ME_QUERY, fetchPolicy: 'no-cache' }),
    ])
    expect(useAuthStore.getState().isAuthenticated).toBe(false)
    expect(useUIStore.getState().toasts).toHaveLength(1)
  })

  it('también reacciona a un HTTP 401', async () => {
    useAuthStore.getState().setAuth('vencido', user)
    fetchMock.mockImplementation(async () => reply({ error: 'no' }, 401))
    await expect(queryMe()).rejects.toThrow()
    expect(useAuthStore.getState().token).toBeNull()
  })

  it('una clave incorrecta en el login no muestra "sesión vencida"', async () => {
    fetchMock.mockImplementation(async () => unauthenticated())
    await expect(
      client.mutate({ mutation: LOGIN_MUTATION, variables: { input: { email: 'a', password: 'b' } } }),
    ).rejects.toThrow()
    expect(useUIStore.getState().toasts).toHaveLength(0)
  })

  it('ignora el rechazo atrasado de un token anterior', async () => {
    useAuthStore.getState().setAuth('viejo', user)
    fetchMock.mockImplementation(async () => {
      useAuthStore.getState().setAuth('nuevo', user)
      return unauthenticated()
    })
    await expect(queryMe()).rejects.toThrow()
    expect(useAuthStore.getState().token).toBe('nuevo')
  })

  it('un error de red no cierra la sesión', async () => {
    useAuthStore.getState().setAuth('ok', user)
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'))
    await expect(queryMe()).rejects.toThrow()
    expect(useAuthStore.getState().token).toBe('ok')
  })

  it('renueva un token de más de un día y no uno reciente', async () => {
    fetchMock.mockImplementation(async () =>
      reply({ data: { refreshSession: { __typename: 'AuthPayload', accessToken: 'renovado' } } }),
    )
    useAuthStore.getState().setAuth('t1', user)
    await renewSessionIfNeeded()
    expect(fetchMock).not.toHaveBeenCalled()

    useAuthStore.setState({ tokenObtainedAt: Date.now() - 2 * DAY })
    await renewSessionIfNeeded()
    expect(useAuthStore.getState().token).toBe('renovado')
    expect(useAuthStore.getState().user).toEqual(user)
  })

  it('no revive la sesión si se cerró durante la renovación', async () => {
    useAuthStore.getState().setAuth('t1', user)
    useAuthStore.setState({ tokenObtainedAt: null })
    fetchMock.mockImplementation(async () => {
      useAuthStore.getState().clearAuth()
      return reply({ data: { refreshSession: { __typename: 'AuthPayload', accessToken: 'x' } } })
    })
    await renewSessionIfNeeded()
    expect(useAuthStore.getState().token).toBeNull()
  })

  it('pausa el polling cuando la página está oculta', async () => {
    const doc = { hidden: true }
    vi.stubGlobal('document', doc)
    fetchMock.mockImplementation(async () => reply({ data: { me: null } }))
    const sub = client.watchQuery({ query: ME_QUERY, pollInterval: 10 }).subscribe(() => {})
    await new Promise((r) => setTimeout(r, 100))
    const hiddenCalls = fetchMock.mock.calls.length
    doc.hidden = false
    await new Promise((r) => setTimeout(r, 100))
    sub.unsubscribe()
    expect(hiddenCalls).toBe(1)
    expect(fetchMock.mock.calls.length).toBeGreaterThan(1)
  })
})
