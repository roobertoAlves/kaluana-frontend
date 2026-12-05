import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { RootStackParamList } from '../navigation/types'
import { useAuth } from '../context/AuthContext'
import { useAssistantStatus } from '../hooks/useAssistantStatus'
import { acceptSuggestion, dismissSuggestion, listSuggestions } from '../services/assistantApi'
import type { AcceptedSuggestion } from '../services/assistantApi'
import { colors, fonts, radius, spacing } from '../styles/tokens'

export function routeFor(a: AcceptedSuggestion): { name: 'Appointments' | 'Appointment' | 'Tasks'; params?: { id: string } } {
  if (a.action === 'OPEN_APPOINTMENT' && a.refId) return { name: 'Appointment', params: { id: a.refId } }
  if (a.action === 'OPEN_CHECKLIST') return { name: 'Tasks' }
  return { name: 'Appointments' }
}

/** Até 3 sugestões do agente. Sem sugestão (ou com a IA desligada), não ocupa espaço. */
export function AgentSuggestions() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>()
  const { user, accessToken } = useAuth()
  const assistant = useAssistantStatus()
  const queryClient = useQueryClient()
  const key = ['suggestions', user?.id] as const
  const query = useQuery({
    queryKey: key,
    queryFn: () => listSuggestions(accessToken ?? ''),
    enabled: Boolean(accessToken) && assistant.enabled,
    retry: false,
  })

  const accept = useMutation({
    mutationFn: (id: string) => acceptSuggestion(accessToken ?? '', id),
    onSuccess: (accepted) => {
      void queryClient.invalidateQueries({ queryKey: key })
      const target = routeFor(accepted)
      if (target.name === 'Appointment' && target.params) navigation.navigate('Appointment', target.params)
      else navigation.navigate(target.name as 'Appointments' | 'Tasks')
    },
  })
  const dismiss = useMutation({
    mutationFn: (id: string) => dismissSuggestion(accessToken ?? '', id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: key }),
  })

  const items = (query.data ?? []).slice(0, 3)
  if (!assistant.enabled || items.length === 0) return null
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>SUGESTÕES PARA HOJE</Text>
      {items.map((s) => (
        <View key={s.id} style={styles.card}>
          <Text style={styles.message}>{s.message}</Text>
          <View style={styles.row}>
            <Pressable onPress={() => accept.mutate(s.id)} accessibilityRole="button" accessibilityLabel={`Aceitar: ${s.message}`} style={styles.primary}>
              <Text style={styles.primaryText}>Aceitar</Text>
            </Pressable>
            <Pressable onPress={() => dismiss.mutate(s.id)} accessibilityRole="button" accessibilityLabel={`Dispensar: ${s.message}`} style={styles.secondary}>
              <Text style={styles.secondaryText}>Dispensar</Text>
            </Pressable>
          </View>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { marginBottom: spacing[3] },
  label: { fontFamily: fonts.displayMedium, fontSize: 11, letterSpacing: 1.4, color: colors.ink, marginBottom: spacing[2] },
  card: { backgroundColor: colors.bgSurface, padding: spacing[4], borderRadius: radius.sm, borderLeftWidth: 2, borderLeftColor: colors.emberBright, marginBottom: spacing[2] },
  message: { fontFamily: fonts.body, fontSize: 15, lineHeight: 21, color: colors.ink },
  row: { flexDirection: 'row', gap: spacing[3], marginTop: spacing[2] },
  primary: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing[4], backgroundColor: colors.ink, borderRadius: radius.sm },
  primaryText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.white },
  secondary: { minHeight: 44, justifyContent: 'center', paddingHorizontal: spacing[2] },
  secondaryText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink, textDecorationLine: 'underline' },
})
