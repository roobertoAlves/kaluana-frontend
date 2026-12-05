import { Pressable, StyleSheet, Text } from 'react-native'
import { useNavigation } from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import type { RootStackParamList } from '../navigation/types'
import type { Appointment } from '../types/domain'
import { useCollection } from '../hooks/useCollection'
import { appointmentsSource } from '../services/appointmentsApi'
import { itemsSummary, nextAppointment, whenLabel } from '../features/appointments/appointmentModel'
import { colors, fonts, radius, spacing } from '../styles/tokens'

/** Card "Próxima consulta". Sem consulta futura, não ocupa espaço. */
export function NextAppointmentCard() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>()
  const { items } = useCollection<Appointment>(appointmentsSource)
  const next = nextAppointment(items)
  if (!next) return null
  return (
    <Pressable
      onPress={() => navigation.navigate('Appointment', { id: next.id })}
      accessibilityRole="button"
      accessibilityLabel={`Próxima consulta: ${next.title}, ${whenLabel(next.scheduledAt)}. ${itemsSummary(next)}`}
      style={styles.card}
    >
      <Text style={styles.label}>PRÓXIMA CONSULTA</Text>
      <Text style={styles.title}>{next.title}</Text>
      <Text style={styles.meta}>{whenLabel(next.scheduledAt)}</Text>
      <Text style={styles.meta}>{itemsSummary(next)}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.bgSurface, padding: spacing[4], borderRadius: radius.sm, borderLeftWidth: 2, borderLeftColor: colors.emberBright, marginBottom: spacing[3], minHeight: 48 },
  label: { fontFamily: fonts.displayMedium, fontSize: 11, letterSpacing: 1.4, color: colors.ink, marginBottom: spacing[1] },
  title: { fontFamily: fonts.bodyBold, fontSize: 17, color: colors.ink },
  meta: { fontFamily: fonts.body, fontSize: 14, color: colors.textSecondary },
})
