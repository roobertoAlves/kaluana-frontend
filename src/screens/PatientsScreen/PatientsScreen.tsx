import { useCallback, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useFocusEffect } from '@react-navigation/native'
import type { RootStackParamList } from '../../navigation/types'
import { Screen } from '../../components/ui/Screen'
import { ArrowButton } from '../../components/ui/ArrowButton'
import { Card, Field, SmallButton, formStyles } from '../../components/ui/forms'
import { useAuth } from '../../context/AuthContext'
import { errorMessage } from '../../services/http'
import { linkByCode, listPatients } from '../../services/professionalApi'
import { patientFacts } from '../../features/professional/professionalModel'

type Props = NativeStackScreenProps<RootStackParamList, 'Patients'>

/** Início do profissional: pacientes vinculados, só com fatos e só do que foi liberado. */
export function PatientsScreen({ navigation }: Props) {
  const { user, accessToken, clearSession } = useAuth()
  const queryClient = useQueryClient()
  const key = ['patients', user?.id] as const
  const [code, setCode] = useState('')
  const [linking, setLinking] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const query = useQuery({ queryKey: key, queryFn: () => listPatients(accessToken ?? ''), enabled: Boolean(accessToken) })
  const { refetch, isFetched } = query
  useFocusEffect(
    useCallback(() => {
      if (isFetched) void refetch()
    }, [isFetched, refetch]),
  )

  async function link() {
    if (code.trim().length < 4) return setMessage('Digite o código gerado pela pessoa.')
    setLinking(true)
    try {
      await linkByCode(accessToken ?? '', code)
      setCode('')
      setMessage('Paciente vinculado. Ele escolhe o que você pode ver.')
      await queryClient.invalidateQueries({ queryKey: key })
    } catch (e) {
      setMessage(errorMessage(e, 'Não foi possível vincular agora.'))
    } finally {
      setLinking(false)
    }
  }

  const patients = query.data?.items ?? []
  return (
    <Screen
      label="MODO PROFISSIONAL"
      title="Pacientes"
      error={query.isError ? errorMessage(query.error, 'Não foi possível carregar os pacientes.') : message}
    >
      {query.isPending && <Text style={formStyles.muted}>Carregando…</Text>}
      {!query.isPending && patients.length === 0 && (
        <Text style={formStyles.muted}>Nenhum paciente vinculado. Peça o código que a pessoa gera no app dela.</Text>
      )}
      {patients.map((p) => {
        const facts = patientFacts(p)
        return (
          <Card key={p.patientId}>
            <Pressable
              onPress={() => navigation.navigate('Patient', { patientId: p.patientId, name: p.name })}
              accessibilityRole="button"
              accessibilityLabel={`Abrir ficha de ${p.name}. ${facts.join('. ')}`}
              style={{ minHeight: 48 }}
            >
              <Text style={formStyles.itemTitle}>{p.name}</Text>
              {facts.length === 0 ? <Text style={formStyles.muted}>Sem dados liberados</Text> : facts.map((f) => (
                <Text key={f} style={formStyles.muted}>{f}</Text>
              ))}
            </Pressable>
          </Card>
        )
      })}

      <Text style={formStyles.sectionTitle}>VINCULAR PACIENTE POR CÓDIGO</Text>
      <Field label="CÓDIGO" value={code} onChangeText={(v) => setCode(v.toUpperCase())} autoCapitalize="characters" placeholder="Ex.: 7F3K9A" />
      <ArrowButton label={linking ? 'VINCULANDO...' : 'Vincular paciente'} variant="secondary" loading={linking} onPress={link} />

      <View style={[formStyles.row, { marginTop: 24 }]}>
        <SmallButton label="Meu perfil" onPress={() => navigation.navigate('Profile')} />
        <SmallButton label="Sair" danger onPress={() => {
            clearSession()
            navigation.reset({ index: 0, routes: [{ name: 'ProfileSelection' }] })
          }} />
      </View>
    </Screen>
  )
}
