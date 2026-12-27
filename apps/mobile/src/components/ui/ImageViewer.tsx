import { Modal, Pressable, Text, useWindowDimensions } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { create } from 'zustand'
import ImageWithFallback from '@/components/ui/ImageWithFallback'

interface ViewedImage {
  uri: string
  title: string
}

/** Foto que se está viendo en grande. */
export const useImageViewer = create<{ image: ViewedImage | null; open: (image: ViewedImage) => void; close: () => void }>()(
  (set) => ({
    image: null,
    open: (image) => set({ image }),
    close: () => set({ image: null }),
  }),
)

/**
 * Visor a pantalla completa; se cierra al tocar. Va una sola vez en la raíz: dentro
 * de una fila, el toque para cerrar llegaría también a la fila.
 */
export function ImageViewer() {
  const { image, close } = useImageViewer()
  const { width, height } = useWindowDimensions()
  const size = Math.min(width - 32, height - 160)

  return (
    <Modal visible={!!image} transparent animationType="fade" onRequestClose={close}>
      <Pressable
        onPress={close}
        accessibilityRole="button"
        accessibilityLabel="Cerrar imagen"
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', alignItems: 'center', justifyContent: 'center', gap: 16 }}
      >
        {image && (
          <>
            <ImageWithFallback
              source={{ uri: image.uri }}
              style={{ width: size, height: size }}
              resizeMode="contain"
              fallback={<Text style={{ color: '#FFFFFF' }}>No se pudo cargar la imagen</Text>}
            />
            <Text style={{ color: '#FFFFFF', fontSize: 18, fontWeight: '700', textAlign: 'center', paddingHorizontal: 16 }}>
              {image.title}
            </Text>
            <Ionicons name="close-circle" size={40} color="#FFFFFF" />
          </>
        )}
      </Pressable>
    </Modal>
  )
}
