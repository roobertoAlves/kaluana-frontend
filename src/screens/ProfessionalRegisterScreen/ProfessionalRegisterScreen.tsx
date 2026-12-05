import { useState } from 'react'
import { Text } from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { RootStackParamList } from '../../navigation/types'
import type { Profession } from '../../types/domain'
import { Screen } from '../../components/ui/Screen'
import { ArrowButton } from '../../components/ui/ArrowButton'
import { ChipGroup, Field, formStyles } from '../../components/ui/forms'
import { useAuth } from '../../context/AuthContext'
import { ApiError, registerProfessional } from '../../services/api'
import { isPendingConfirmation } from '../../types'
import { PROFESSIONS, validateProfessional } from '../../features/professional/professionalModel'

type Props = NativeStackScreenProps<RootStackParamList, 'ProfessionalRegister'>

export function ProfessionalRegisterScreen({ navigation }: Props) {
  const { setSession } = useAuth()
  const [form, setForm] = useState({ name: '', email: '', password: '', councilNumber: '', councilUf: '' })
  const [profession, setProfession] = useState<Profession>('PSICOLOGO')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const update = (field: keyof typeof form, value: string) => setForm((prev) => ({ ...prev, [field]: value }))

  async function submit() {
    const invalid = validateProfessional(form)
    if (invalid) return setError(invalid)
    setError(null)
    setSubmitting(true)
    try {
      const auth = await registerProfessional({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        profession,
        councilNumber: form.councilNumber.trim(),
        councilUf: form.councilUf.trim().toUpperCase(),
      })
      if (isPendingConfirmation(auth)) {
        navigation.reset({ index: 0, routes: [{ name: 'CheckEmail', params: { email: auth.user.email } }] })
        return
      }
      setSession(auth)
      navigation.reset({ index: 0, routes: [{ name: 'LoginSuccess' }] })
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Erro inesperado. Tente novamente.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Screen label="KALUANA · MODO PROFISSIONAL" title="Cadastro de profissional" onBack={() => navigation.navigate('ProfileSelection')} error={error}>
      <Text style={[formStyles.muted, { marginBottom: 16 }]}>
        O número do conselho fica guardado no seu cadastro. O Kaluanã não confirma o registro junto ao conselho.
      </Text>
      <Field label="NOME" value={form.name} onChangeText={(v) => update('name', v)} autoCapitalize="words" autoComplete="name" />
      <Field label="E-MAIL" value={form.email} onChangeText={(v) => update('email', v)} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <Field label="SENHA" value={form.password} onChangeText={(v) => update('password', v)} secureTextEntry autoComplete="password-new" />
      <ChipGroup label="PROFISSÃO" options={PROFESSIONS} value={profession} onChange={setProfession} />
      <Field label="NÚMERO DO CONSELHO" value={form.councilNumber} onChangeText={(v) => update('councilNumber', v)} autoCapitalize="characters" maxLength={20} />
      <Field label="UF DO CONSELHO" value={form.councilUf} onChangeText={(v) => update('councilUf', v.toUpperCase())} autoCapitalize="characters" maxLength={2} placeholder="SP" />
      <ArrowButton label={submitting ? 'CRIANDO...' : 'CRIAR CONTA'} loading={submitting} onPress={submit} />
    </Screen>
  )
}
