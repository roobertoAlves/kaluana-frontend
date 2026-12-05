import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useQueries, useQuery } from '@tanstack/react-query'
import { useAuth } from '../context/AuthContext'
import { fetchLinkedReport } from '../services/reportsApi'
import { listDependents } from '../services/professionalApi'
import { comparisonBars, dependentToday } from '../features/professional/professionalModel'
import { colors, fonts, radius, spacing } from '../styles/tokens'

interface Props {
  onOpenReport: (dependentId: string) => void
}

/** Seletor de dependentes (chips), resumo de hoje do escolhido e comparação da semana. Sem dependentes, não aparece. */
export function DependentsPanel({ onOpenReport }: Props) {
  const { user, accessToken } = useAuth()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const dependents = useQuery({ queryKey: ['dependents', user?.id], queryFn: () => listDependents(accessToken ?? ''), enabled: Boolean(accessToken) })
  const list = dependents.data ?? []
  const selected = list.find((d) => d.id === selectedId) ?? list[0]

  const reports = useQueries({
    queries: list.length > 1
      ? list.filter((d) => !d.blocked).map((d) => ({
          queryKey: ['dependent-week', d.id],
          queryFn: () => fetchLinkedReport(accessToken ?? '', d.id, 7),
          enabled: Boolean(accessToken),
          retry: false,
        }))
      : [],
  })
  const visible = list.filter((d) => !d.blocked)
  const bars = comparisonBars(
    visible.flatMap((d, i) => {
      const r = reports[i]?.data
      const value = r?.usage?.tasksCompleted ?? r?.tasks?.completed.length
      return value === undefined ? [] : [{ id: d.id, name: d.name.split(' ')[0], value }]
    }),
  )

  if (!selected) return null
  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>DEPENDENTES</Text>
      <View style={styles.chips} accessibilityRole="radiogroup">
        {list.map((d) => {
          const on = d.id === selected.id
          return (
            <Pressable
              key={d.id}
              onPress={() => setSelectedId(d.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={[styles.chip, on && styles.chipOn]}
            >
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{d.name.split(' ')[0]}</Text>
            </Pressable>
          )
        })}
      </View>
      <View style={styles.card}>
        <Text style={styles.title}>{selected.name}</Text>
        {dependentToday(selected).map((line) => (
          <Text key={line} style={styles.meta}>{line}</Text>
        ))}
        {!selected.blocked && (
          <Pressable onPress={() => onOpenReport(selected.id)} accessibilityRole="button" style={styles.link}>
            <Text style={styles.linkText}>Ver relatório de {selected.name.split(' ')[0]}</Text>
          </Pressable>
        )}
      </View>
      {bars.length > 0 && (
        <View style={styles.card}>
          <Text style={styles.label}>TAREFAS CONCLUÍDAS NA SEMANA</Text>
          {bars.map((b) => (
            <View key={b.id} style={styles.barRow} accessible accessibilityLabel={`${b.name}: ${b.value} tarefas concluídas`}>
              <Text style={styles.barName}>{b.name}</Text>
              <View style={styles.track}>
                <View style={[styles.fill, { flex: Math.max(b.ratio, 0.02) }]} />
                <View style={{ flex: 1 - Math.max(b.ratio, 0.02) }} />
              </View>
              <Text style={styles.barValue}>{b.value}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { marginTop: spacing[5] },
  label: { fontFamily: fonts.displayMedium, fontSize: 11, letterSpacing: 1.4, color: colors.ink, marginBottom: spacing[2] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[2], marginBottom: spacing[3] },
  chip: { minHeight: 48, justifyContent: 'center', paddingHorizontal: spacing[4], borderWidth: 1, borderColor: colors.ink, borderRadius: radius.sm, backgroundColor: colors.bgSurface },
  chipOn: { backgroundColor: colors.ink },
  chipText: { fontFamily: fonts.body, fontSize: 15, color: colors.ink },
  chipTextOn: { color: colors.white, fontFamily: fonts.bodyBold },
  card: { backgroundColor: colors.bgSurface, padding: spacing[4], borderRadius: radius.sm, borderLeftWidth: 2, borderLeftColor: colors.emberBright, marginBottom: spacing[3] },
  title: { fontFamily: fonts.bodyBold, fontSize: 17, color: colors.ink, marginBottom: spacing[1] },
  meta: { fontFamily: fonts.body, fontSize: 14, color: colors.textSecondary },
  link: { minHeight: 44, justifyContent: 'center' },
  linkText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink, textDecorationLine: 'underline' },
  barRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], minHeight: 32 },
  barName: { width: 72, fontFamily: fonts.body, fontSize: 14, color: colors.ink },
  track: { flex: 1, flexDirection: 'row', height: 12, backgroundColor: colors.cream, borderRadius: 2, overflow: 'hidden' },
  fill: { backgroundColor: colors.emberBright },
  barValue: { width: 28, textAlign: 'right', fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink },
})
