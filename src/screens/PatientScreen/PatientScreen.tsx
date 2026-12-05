import { useState } from 'react'
import { Text } from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useQuery } from '@tanstack/react-query'
import type { RootStackParamList } from '../../navigation/types'
import { Screen } from '../../components/ui/Screen'
import { ArrowButton } from '../../components/ui/ArrowButton'
import { Card, ChipGroup, formStyles } from '../../components/ui/forms'
import { useAuth } from '../../context/AuthContext'
import { errorMessage } from '../../services/http'
import { linkedAppointments, patientSummary } from '../../services/professionalApi'
import { sharePdf } from '../../services/patientPdf'
import { SUMMARY_DISCLAIMER, periodRange, summaryHtml, summaryLines } from '../../features/professional/professionalModel'
import { itemsSummary, whenLabel } from '../../features/appointments/appointmentModel'

type Props = NativeStackScreenProps<RootStackParamList, 'Patient'>

const PERIODS = [{ value: 7, label: '7 dias' }, { value: 30, label: '30 dias' }, { value: 90, label: '90 dias' }]

export function PatientScreen({ navigation, route }: Props) {
  const { patientId, name } = route.params
  const { accessToken } = useAuth()
  const [days, setDays] = useState(30)
  const [pdfError, setPdfError] = useState<string | null>(null)
  const [now] = useState(() => Date.now())
  const { from, to } = periodRange(days)

  const summary = useQuery({
    queryKey: ['patient-summary', patientId, from, to],
    queryFn: () => patientSummary(accessToken ?? '', patientId, from, to),
    enabled: Boolean(accessToken),
  })
  const appointments = useQuery({
    queryKey: ['patient-appointments', patientId],
    queryFn: () => linkedAppointments(accessToken ?? '', patientId),
    enabled: Boolean(accessToken),
    retry: false,
  })

  const upcoming = (appointments.data ?? []).filter((a) => new Date(a.scheduledAt).getTime() >= now)
  const agenda = upcoming.flatMap((a) => (a.agendaText ? a.agendaText.split('\n').map((l) => l.trim()).filter(Boolean) : []))

  async function exportPdf() {
    if (!summary.data) return
    try {
      setPdfError(null)
      await sharePdf(summaryHtml(summary.data, agenda), `Resumo de ${name}`)
    } catch (e) {
      setPdfError(errorMessage(e, 'Não foi possível gerar o PDF.'))
    }
  }

  const error = summary.isError ? errorMessage(summary.error, 'Não foi possível carregar o resumo.') : pdfError
  return (
    <Screen label="MODO PROFISSIONAL" title={name} onBack={() => navigation.goBack()} error={error}>
      <Text style={formStyles.sectionTitle}>PAUTA</Text>
      {agenda.length === 0 ? (
        <Text style={formStyles.muted}>Sem pauta compartilhada para as próximas consultas.</Text>
      ) : (
        agenda.map((line, i) => (
          <Text key={`${line}-${i}`} style={formStyles.muted}>
            • {line}
          </Text>
        ))
      )}

      <Text style={formStyles.sectionTitle}>CONSULTAS</Text>
      {appointments.isError ? (
        <Text style={formStyles.muted}>{errorMessage(appointments.error, 'As consultas não estão liberadas para você.')}</Text>
      ) : upcoming.length === 0 ? (
        <Text style={formStyles.muted}>Nenhuma consulta futura.</Text>
      ) : (
        upcoming.map((a) => (
          <Card key={a.id}>
            <Text style={formStyles.itemTitle}>{a.title}</Text>
            <Text style={formStyles.muted}>{whenLabel(a.scheduledAt)}</Text>
            <Text style={formStyles.muted}>{itemsSummary(a)}</Text>
          </Card>
        ))
      )}

      <Text style={formStyles.sectionTitle}>RESUMO POR PERÍODO</Text>
      <ChipGroup label="PERÍODO" options={PERIODS} value={days} onChange={setDays} />
      {summary.isPending && <Text style={formStyles.muted}>Carregando…</Text>}
      {summary.data && (
        <Card>
          {summaryLines(summary.data).map((l) => (
            <Text key={l} style={formStyles.muted}>
              {l}
            </Text>
          ))}
        </Card>
      )}
      <Text style={formStyles.muted}>{SUMMARY_DISCLAIMER}</Text>
      {summary.data && <ArrowButton label="Exportar PDF" variant="secondary" onPress={exportPdf} />}
    </Screen>
  )
}
