// Descargar y abrir archivos de texto en la web (la app se usa como web instalada).

export async function saveTextFile(fileName: string, content: string): Promise<void> {
  const file = new File([content], fileName, { type: 'application/json' })

  // En el celular, el menú de compartir es más fiable que una descarga (sobre todo en iPhone).
  const touch = window.matchMedia?.('(pointer: coarse)').matches
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] })
      return
    } catch (error) {
      if ((error as Error).name === 'AbortError') return
      // Si compartir falla, se intenta la descarga normal.
    }
  }

  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Abre el selector de archivos. Si se cancela, la promesa no se resuelve. */
export function pickTextFile(): Promise<string | null> {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json,.txt,application/json,text/plain'
    input.onchange = () => {
      const file = input.files?.[0]
      if (file) file.text().then(resolve, () => resolve(null))
      else resolve(null)
    }
    input.click()
  })
}
