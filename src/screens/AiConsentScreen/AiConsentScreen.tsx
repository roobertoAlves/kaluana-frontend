import { useState } from 'react'
import { Text, View } from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useQueryClient } from '@tanstack/react-query'
import type { RootStackParamList } from '../../navigation/types'
import { Screen } from '../../components/ui/Screen'
import { ArrowButton } from '../../components/ui/ArrowButton'
import { Card, formStyles } from '../../components/ui/forms'
import { useAuth } from '../../context/AuthContext'
import { assistantStatusKey, useAssistantStatus } from '../../hooks/useAssistantStatus'
import { giveAiConsent, revokeAiConsent } from '../../services/assistantApi'
import { errorMessage } from '../../services/http'
import { AI_CONSENT_POINTS, AI_CONSENT_TEXT_APPROVED } from '../../features/assistant/consentText'

type Props = NativeStackScreenProps<RootStackParamList, 'AiConsent'>

export function AiConsentScreen({ navigation }: Props) {
  const { user, accessToken } = useAuth()
  const status = useAssistantStatus()
  const queryClient = useQueryClient()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function change(grant: boolean) {
    if (!accessToken) return
    setBusy(true)
    try {
      await (grant ? giveAiConsent(accessToken) : revokeAiConsent(accessToken))
      await queryClient.invalidateQueries({ queryKey: assistantStatusKey(user?.id) })
      setError(null)
    } catch (e) {
      setError(errorMessage(e, 'Não foi possível salvar agora.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Screen label="KALUANA · ASSISTENTE" title="Ajuda da IA" onBack={() => navigation.goBack()} error={error}>
      <Text style={formStyles.muted}>
        {status.consented ? 'A IA está ligada para você.' : 'A IA está desligada. Ela só passa a funcionar depois do seu consentimento.'}
      </Text>
      {!status.serverEnabled && <Text style={[formStyles.muted, { marginTop: 8 }]}>Este servidor ainda não tem um assistente configurado.</Text>}
      <Text style={formStyles.sectionTitle}>O QUE VOCÊ ESTÁ ACEITANDO</Text>
      {AI_CONSENT_POINTS.map((p) => (
        <Card key={p}>
          <Text style={formStyles.muted}>{p}</Text>
        </Card>
      ))}
      {!AI_CONSENT_TEXT_APPROVED && <Text style={formStyles.muted}>Texto provisório, ainda sem aprovação do orientador.</Text>}
      <View style={{ marginTop: 16 }}>
        {status.consented ? (
          <ArrowButton label={busy ? 'SALVANDO...' : 'Desligar a IA'} variant="secondary" loading={busy} onPress={() => void change(false)} />
        ) : (
          <ArrowButton label={busy ? 'SALVANDO...' : 'Li e aceito ligar a IA'} loading={busy} onPress={() => void change(true)} />
        )}
      </View>
    </Screen>
  )
}
