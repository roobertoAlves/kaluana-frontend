import { useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { RootStackParamList } from '../../navigation/types'
import type { Appointment, AppointmentItem } from '../../types/domain'
import { Screen } from '../../components/ui/Screen'
import { ArrowButton } from '../../components/ui/ArrowButton'
import { Card, Field, SmallButton, formStyles } from '../../components/ui/forms'
import { useAuth } from '../../context/AuthContext'
import { addItem, createAgreements, getAppointment, removeItem, setItemDone, shareAgenda } from '../../services/appointmentsApi'
import { appointmentAgenda } from '../../services/assistantApi'
import { useAssistantStatus } from '../../hooks/useAssistantStatus'
import { errorMessage } from '../../services/http'
import { MAX_ITEM_LENGTH, whenLabel } from '../../features/appointments/appointmentModel'

type Props = NativeStackScreenProps<RootStackParamList, 'Appointment'>

export function AppointmentScreen({ navigation, route }: Props) {
  const { id } = route.params
  const { user, accessToken } = useAuth()
  const queryClient = useQueryClient()
  const key = ['appointment', user?.id, id] as const
  const [text, setText] = useState('')
  const [agreement, setAgreement] = useState('')
  const [agreements, setAgreements] = useState<string[]>([])
  const [message, setMessage] = useState<string | null>(null)
  const assistant = useAssistantStatus()
  const [agendaDraft, setAgendaDraft] = useState<string | null>(null)

  const query = useQuery<Appointment>({ queryKey: key, queryFn: () => getAppointment(accessToken ?? '', id), enabled: Boolean(accessToken) })
  const appointment = query.data
  const items = appointment?.items ?? []

  const refreshList = () => queryClient.invalidateQueries({ queryKey: ['collection', user?.id ?? 'anon', 'appointments'] })
  const setItems = (next: AppointmentItem[]) =>
    queryClient.setQueryData<Appointment>(key, (old) =>
      old ? { ...old, items: next, itemsTotal: next.length, itemsDone: next.filter((i) => i.done).length } : old,
    )

  const failure = (e: unknown) => setMessage(errorMessage(e, 'Não foi possível salvar agora.'))

  const add = useMutation({
    mutationFn: (value: string) => addItem(accessToken ?? '', id, value),
    onSuccess: (item) => {
      setItems([...items, item])
      setText('')
      setMessage(null)
      void refreshList()
    },
    onError: failure,
  })

  const toggle = useMutation({
    mutationFn: (item: AppointmentItem) => setItemDone(accessToken ?? '', id, item, !item.done),
    onSuccess: (saved) => {
      setItems(items.map((i) => (i.id === saved.id ? saved : i)))
      setMessage(null)
      void refreshList()
    },
    onError: failure,
  })

  const drop = useMutation({
    mutationFn: (item: AppointmentItem) => removeItem(accessToken ?? '', id, item.id).then(() => item.id),
    onSuccess: (itemId) => {
      setItems(items.filter((i) => i.id !== itemId))
      setMessage(null)
      void refreshList()
    },
    onError: failure,
  })

  const send = useMutation({
    mutationFn: () => createAgreements(accessToken ?? '', id, agreements.map((t) => ({ text: t }))),
    onSuccess: (tasks) => {
      setAgreements([])
      setMessage(`${tasks.length} ${tasks.length === 1 ? 'tarefa criada' : 'tarefas criadas'}. Veja em Tarefas.`)
      void queryClient.invalidateQueries({ queryKey: ['collection', user?.id ?? 'anon', 'tasks'] })
    },
    onError: failure,
  })

  const generate = useMutation({
    mutationFn: () => appointmentAgenda(accessToken ?? '', id, true),
    onSuccess: (r) => {
      setAgendaDraft(r.text)
      setMessage(null)
    },
    onError: () => setMessage('O assistente não respondeu agora. Você pode escrever a pauta à mão.'),
  })

  const share = useMutation({
    mutationFn: (text: string) => shareAgenda(accessToken ?? '', id, text),
    onSuccess: (saved) => {
      queryClient.setQueryData<Appointment>(key, (old) => (old ? { ...old, agendaText: saved.agendaText } : old))
      setAgendaDraft(null)
      setMessage('Pauta compartilhada com quem acompanha você e liberou consultas.')
      void refreshList()
    },
    onError: failure,
  })

  function addAgreement() {
    const value = agreement.trim()
    if (!value) return
    setAgreements([...agreements, value.slice(0, 120)])
    setAgreement('')
  }

  const title = appointment?.title ?? 'Consulta'
  return (
    <Screen label="KALUANA · CONSULTA" title={title} onBack={() => navigation.goBack()} error={query.isError ? errorMessage(query.error, 'Não foi possível abrir a consulta.') : message}>
      {appointment && (
        <Text style={formStyles.muted}>
          {whenLabel(appointment.scheduledAt)}
          {appointment.professionalName ? ` · ${appointment.professionalName}` : ''}
          {appointment.location ? ` · ${appointment.location}` : ''}
        </Text>
      )}

      <Text style={formStyles.sectionTitle}>LEVAR PARA A CONSULTA</Text>
      {items.length === 0 && <Text style={formStyles.muted}>Anote dúvidas, o que mudou e o que você quer lembrar de falar.</Text>}
      {items.map((item) => (
        <Card key={item.id}>
          <View style={formStyles.row}>
            <Pressable
              onPress={() => toggle.mutate(item)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: item.done }}
              accessibilityLabel={item.text}
              style={{ flex: 1, minHeight: 44, justifyContent: 'center' }}
            >
              <Text style={[formStyles.itemTitle, item.done && { textDecorationLine: 'line-through', opacity: 0.6 }]}>
                {item.done ? '☑ ' : '☐ '}
                {item.text}
              </Text>
            </Pressable>
            <SmallButton label="Remover" danger onPress={() => drop.mutate(item)} />
          </View>
        </Card>
      ))}
      <Field label="+ ANOTAR" value={text} onChangeText={setText} maxLength={MAX_ITEM_LENGTH} placeholder="Ex.: perguntar sobre o sono" returnKeyType="done" onSubmitEditing={() => text.trim() && add.mutate(text)} />
      <ArrowButton label="Anotar" variant="secondary" onPress={() => text.trim() && add.mutate(text)} />

      <Text style={formStyles.sectionTitle}>PAUTA</Text>
      {agendaDraft === null ? (
        <>
          <Text style={formStyles.muted}>{appointment?.agendaText ? appointment.agendaText : 'Nenhuma pauta compartilhada.'}</Text>
          {assistant.enabled && <ArrowButton label={generate.isPending ? 'Montando…' : 'Gerar pauta com IA'} variant="secondary" loading={generate.isPending} onPress={() => generate.mutate()} />}
          <SmallButton label="Escrever pauta" onPress={() => setAgendaDraft(appointment?.agendaText ?? items.map((i) => `- ${i.text}`).join('\n'))} />
        </>
      ) : (
        <>
          <Text style={formStyles.muted}>Revise e edite. Nada é compartilhado até você tocar em Compartilhar.</Text>
          <Field label="PAUTA" value={agendaDraft} onChangeText={setAgendaDraft} multiline maxLength={2000} style={{ minHeight: 120, textAlignVertical: 'top' }} />
          <ArrowButton label="Compartilhar pauta" onPress={() => share.mutate(agendaDraft)} />
          <SmallButton label="Descartar" onPress={() => setAgendaDraft(null)} />
        </>
      )}

      <Text style={formStyles.sectionTitle}>DEPOIS DA CONSULTA: COMBINADOS</Text>
      <Text style={formStyles.muted}>Cada combinado vira uma tarefa ligada a esta consulta.</Text>
      {agreements.map((a, i) => (
        <Card key={`${a}-${i}`}>
          <View style={formStyles.row}>
            <Text style={[formStyles.itemTitle, { flex: 1 }]}>{a}</Text>
            <SmallButton label="Tirar" danger onPress={() => setAgreements(agreements.filter((_, j) => j !== i))} />
          </View>
        </Card>
      ))}
      <Field label="NOVO COMBINADO" value={agreement} onChangeText={setAgreement} maxLength={120} placeholder="Ex.: tomar o exame de sangue" returnKeyType="done" onSubmitEditing={addAgreement} />
      <ArrowButton label="Adicionar combinado" variant="secondary" onPress={addAgreement} />
      {agreements.length > 0 && (
        <View style={{ marginTop: 12 }}>
          <ArrowButton label={`Criar ${agreements.length} ${agreements.length === 1 ? 'tarefa' : 'tarefas'}`} onPress={() => send.mutate()} />
        </View>
      )}
    </Screen>
  )
}
