import { View } from 'react-native'
import { Tabs, Redirect } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '@/theme/ThemeProvider'
import { useAuthStore } from '@/stores/authStore'
import TabBarButton from '@/components/ui/TabBarButton'
import { ImageViewer } from '@/components/ui/ImageViewer'
import { useNotifications } from '@/hooks/useNotifications'

export default function AppLayout() {
  const { colors } = useTheme()
  const insets = useSafeAreaInsets()
  const isAuthenticated = useAuthStore(state => state.isAuthenticated)
  const user = useAuthStore(state => state.user)
  const isAdmin = user?.role === 'SUPER_ADMIN'

  // Initialize push notifications (only when authenticated)
  useNotifications()

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />
  }

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        initialRouteName="routine"
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primaryText,
          tabBarInactiveTintColor: colors.textSecondary,
          tabBarStyle: {
            backgroundColor: colors.surface,
            borderTopColor: colors.border,
            // Aire inferior: el estilo propio pisa el alto/padding por defecto
            // de la librería (que en Android con gestos queda en ~0).
            height: 64 + insets.bottom,
            paddingBottom: Math.max(insets.bottom, 10),
            paddingTop: 6,
          },
          tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
        }}
      >
        <Tabs.Screen
          name="routine"
          options={{
            title: 'Rutina',
            tabBarLabel: 'Rutina',
            tabBarIcon: ({ color, size }) => <Ionicons name="calendar" size={size} color={color} />,
            tabBarButton: (props) => (
              <TabBarButton {...props} rootHref="/(app)/routine" />
            ),
          }}
        />
        <Tabs.Screen
          name="groups"
          options={{
            title: 'Grupos',
            tabBarLabel: 'Grupos',
            tabBarIcon: ({ color, size }) => <Ionicons name="barbell" size={size} color={color} />,
            tabBarButton: (props) => (
              <TabBarButton {...props} rootHref="/(app)/groups" />
            ),
          }}
        />
        <Tabs.Screen
          name="timer"
          options={{
            title: 'Timer',
            tabBarLabel: 'Timer',
            tabBarIcon: ({ color, size }) => <Ionicons name="timer" size={size} color={color} />,
            tabBarButton: (props) => (
              <TabBarButton {...props} rootHref="/(app)/timer" />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'Perfil',
            tabBarLabel: 'Perfil',
            tabBarIcon: ({ color, size }) => <Ionicons name="person" size={size} color={color} />,
            tabBarButton: (props) => (
              <TabBarButton {...props} rootHref="/(app)/profile" />
            ),
          }}
        />
        <Tabs.Screen
          name="admin"
          options={{
            title: 'Admin',
            tabBarLabel: 'Admin',
            tabBarIcon: ({ color, size }) => <Ionicons name="settings" size={size} color={color} />,
            tabBarButton: isAdmin
              ? (props) => <TabBarButton {...props} rootHref="/(app)/admin" />
              : () => <View style={{ display: 'none' }} />,
          }}
        />
      </Tabs>
      <ImageViewer />
    </View>
  )
}
