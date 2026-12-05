import { useState } from 'react'
import { Alert, Pressable, Text, View } from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { RootStackParamList } from '../../navigation/types'
import type { Appointment } from '../../types/domain'
import { Screen } from '../../components/ui/Screen'
import { ArrowButton } from '../../components/ui/ArrowButton'
import { Card, Field, SmallButton, formStyles } from '../../components/ui/forms'
import { DateField, TimeField } from '../../components/ui/pickers/fields'
import { useCollection } from '../../hooks/useCollection'
import { newId } from '../../services/storage'
import { appointmentsSource } from '../../services/appointmentsApi'
import { cancelAppointmentAlert, ensureNotificationSetup, scheduleAppointmentAlert } from '../../services/notifications'
import { alertTime, dayOf, isUpcoming, itemsSummary, sortAgenda, timeOf, toIso, whenLabel } from '../../features/appointments/appointmentModel'
import { formatDay } from '../../features/time/timeValues'

type Props = NativeStackScreenProps<RootStackParamList, 'Appointments'>

interface Draft {
  id: string | null
  title: string
  professionalName: string
  location: string
  day: string
  time: string
}

const emptyDraft = (): Draft => ({ id: null, title: '', professionalName: '', location: '', day: formatDay(new Date()), time: '09:00' })

export function AppointmentsScreen({ navigation }: Props) {
  const { items, upsert, remove, error: apiError } = useCollection<Appointment>(appointmentsSource)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [error, setError] = useState<string | null>(null)

  const agenda = sortAgenda(items)

  async function save() {
    if (!draft) return
    if (!draft.title.trim()) return setError('Dê um nome à consulta.')
    const previous = items.find((a) => a.id === draft.id)
    const candidate: Appointment = {
      id: draft.id ?? newId(),
      title: draft.title.trim(),
      professionalName: draft.professionalName.trim() || null,
      location: draft.location.trim() || null,
      scheduledAt: toIso(draft.day, draft.time),
      itemsTotal: previous?.itemsTotal ?? 0,
      itemsDone: previous?.itemsDone ?? 0,
      items: previous?.items ?? [],
      agendaText: previous?.agendaText ?? null,
    }
    const saved = await upsert(candidate)
    if (!saved) return
    if (await ensureNotificationSetup()) await scheduleAppointmentAlert(saved.id, saved.title, alertTime(saved))
    setDraft(null)
    setError(null)
  }

  function edit(a: Appointment) {
    setError(null)
    setDraft({ id: a.id, title: a.title, professionalName: a.professionalName ?? '', location: a.location ?? '', day: dayOf(a.scheduledAt), time: timeOf(a.scheduledAt) })
  }

  function confirmDelete(a: Appointment) {
    Alert.alert(`Excluir "${a.title}"?`, 'Os itens anotados nesta consulta também saem da sua lista.', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Excluir',
        style: 'destructive',
        onPress: () => {
          void remove(a.id).then(async (ok) => {
            if (ok) await cancelAppointmentAlert(a.id)
          })
        },
      },
    ])
  }

  return (
    <Screen label="KALUANA · CONSULTAS" title="Consultas" onBack={() => navigation.goBack()} error={apiError}>
      {agenda.length === 0 && !draft && <Text style={formStyles.muted}>Cadastre uma consulta para anotar o que levar e o que combinar.</Text>}

      {agenda.map((a) => (
        <Card key={a.id}>
          <Pressable onPress={() => navigation.navigate('Appointment', { id: a.id })} accessibilityRole="button" accessibilityLabel={`Abrir consulta ${a.title}, ${whenLabel(a.scheduledAt)}`}>
            <Text style={formStyles.itemTitle}>{a.title}</Text>
            <Text style={formStyles.muted}>
              {whenLabel(a.scheduledAt)}
              {a.professionalName ? ` · ${a.professionalName}` : ''}
              {a.location ? ` · ${a.location}` : ''}
            </Text>
            <Text style={formStyles.muted}>{isUpcoming(a) ? itemsSummary(a) : 'Já aconteceu'}</Text>
          </Pressable>
          <View style={formStyles.row}>
            <SmallButton label="Editar" onPress={() => edit(a)} />
            <SmallButton label="Excluir" danger onPress={() => confirmDelete(a)} />
          </View>
        </Card>
      ))}

      {draft ? (
        <View style={{ marginTop: 16 }}>
          <Field label="NOME DA CONSULTA" value={draft.title} onChangeText={(title) => setDraft({ ...draft, title })} autoCapitalize="sentences" error={error} />
          <Field label="PROFISSIONAL (OPCIONAL)" value={draft.professionalName} onChangeText={(professionalName) => setDraft({ ...draft, professionalName })} autoCapitalize="words" />
          <Field label="LOCAL (OPCIONAL)" value={draft.location} onChangeText={(location) => setDraft({ ...draft, location })} />
          <DateField label="DIA" value={draft.day} onChange={(day) => setDraft({ ...draft, day })} minimumDate={new Date()} />
          <TimeField label="HORA" value={draft.time} onChange={(time) => setDraft({ ...draft, time })} />
          <ArrowButton label="Salvar consulta" onPress={save} />
          <SmallButton label="Cancelar" onPress={() => { setDraft(null); setError(null) }} />
        </View>
      ) : (
        <View style={{ marginTop: 16 }}>
          <ArrowButton label="Nova consulta" variant="secondary" onPress={() => { setError(null); setDraft(emptyDraft()) }} />
        </View>
      )}
    </Screen>
  )
}
