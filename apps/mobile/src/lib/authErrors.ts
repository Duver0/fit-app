// La API responde estos errores en inglés.
const MESSAGES: Record<string, string> = {
  'Invalid credentials': 'El correo o la contraseña no son correctos',
  'Email already registered': 'Ya existe una cuenta con ese correo. Inicia sesión.',
  'Failed to fetch': 'No hay conexión. Revisa tu internet e intenta de nuevo.',
}

export function authErrorMessage(error: any): string {
  const message = error?.graphQLErrors?.[0]?.message || error?.message || ''
  if (message === 'Bad Request Exception') return 'Revisa que el correo esté bien escrito'
  return MESSAGES[message] || 'No se pudo completar. Intenta de nuevo.'
}
