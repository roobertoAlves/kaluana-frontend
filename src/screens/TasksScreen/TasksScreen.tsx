import { useMemo, useState } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { RootStackParamList } from '../../navigation/types'
import type { Task } from '../../types/domain'
import { Screen } from '../../components/ui/Screen'
import { formStyles } from '../../components/ui/forms'
import { Icon } from '../../components/ui/Icons'
import { PressableScale } from '../../components/motion/PressableScale'
import { Sheet } from '../../components/ui/pickers/Sheet'
import { useAuth } from '../../context/AuthContext'
import { useTasks } from '../../hooks/useTasks'
import { useAssistantStatus } from '../../hooks/useAssistantStatus'
import { parseTaskPhrase, taskChecklist } from '../../services/assistantApi'
import { errorMessage } from '../../services/http'
import { newId, todayKey } from '../../services/storage'
import { GROUP_TITLE, doneConfirmation, focusSteps, groupTasks } from '../../features/tasks/taskModel'
import { parseQuickTask } from '../../features/tasks/quickAdd'
import type { QuickKind, QuickParse } from '../../features/tasks/quickAdd'
import { fromAssistant, shouldOfferAssistant, withoutKind } from '../../features/tasks/assistantParse'
import { TaskRow } from './TaskRow'
import { TaskFormSheet } from './TaskFormSheet'
import { QuickChips } from './QuickChips'
import { colors, fonts, radius, spacing } from '../../styles/tokens'

type Props = NativeStackScreenProps<RootStackParamList, 'Tasks'>

type Form = { mode: 'new' } | { mode: 'edit'; task: Task }
type Confirm = { kind: 'done' | 'delete'; task: Task }

export function TasksScreen({ navigation }: Props) {
  const { accessToken } = useAuth()
  const tasks = useTasks()
  const assistant = useAssistantStatus()
  const [title, setTitle] = useState('')
  const [ignored, setIgnored] = useState<ReadonlySet<QuickKind>>(new Set())
  const [form, setForm] = useState<Form | null>(null)
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [showDone, setShowDone] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const today = todayKey()
  const [aiParsed, setAiParsed] = useState<QuickParse | null>(null)
  const [interpreting, setInterpreting] = useState(false)
  const ruleParsed = useMemo(() => parseQuickTask(title, new Date(), ignored), [title, ignored])
  const parsed = aiParsed ?? ruleParsed
  const offerAssistant = assistant.enabled && !!accessToken && !aiParsed && shouldOfferAssistant(title, ruleParsed)

  const groups = groupTasks(tasks.items, today)
  const pendingCount = tasks.items.filter((t) => !t.done).length
  const todayCount = groups.filter((g) => g.key === 'today' || g.key === 'overdue').reduce((n, g) => n + g.tasks.length, 0)

  
  async function quickAdd() {
    if (!parsed.title) return
    const saved = await tasks.add({
      id: newId(),
      title: parsed.title,
      priority: parsed.priority ?? 'MEDIUM',
      estimatedMinutes: parsed.estimatedMinutes ?? null,
      dueDate: parsed.dueDate ?? today,
      done: false,
      completedAt: null,
      steps: parsed.steps.map((text) => ({ id: newId(), text, done: false })),
    })
    if (!saved) return
    changeTitle('')
    setExpanded(saved.id)
  }

  function changeTitle(text: string) {
    setTitle(text)
    setAiParsed(null)
    if (!text.trim()) setIgnored(new Set())
  }

  async function interpret() {
    if (!accessToken || interpreting) return
    setInterpreting(true)
    setLocalError(null)
    try {
      setAiParsed(fromAssistant(await parseTaskPhrase(accessToken, title.trim(), today), new Date()))
    } catch (e) {
      setLocalError(errorMessage(e, 'O assistente não conseguiu interpretar agora. A tarefa pode ser salva como está.'))
    } finally {
      setInterpreting(false)
    }
  }

  function undo(kind: QuickKind) {
    if (aiParsed) setAiParsed(withoutKind(aiParsed, kind))
    else setIgnored(new Set([...ignored, kind]))
  }

  async function save(task: Task) {
    const isNew = form?.mode === 'new'
    const saved = isNew ? await tasks.add(task) : await tasks.upsert(task)
    if (!saved) return
    setForm(null)
    if (isNew) setExpanded(saved.id)
  }

  async function confirmAction() {
    if (!confirm) return
    const { kind, task } = confirm
    setConfirm(null)
    if (kind === 'done') await tasks.setDone(task, true)
    else await tasks.remove(task.id)
  }

  async function suggest(task: Task): Promise<string[] | null> {
    if (!accessToken) return null
    try {
      setLocalError(null)
      return (await taskChecklist(accessToken, task.id)).steps
    } catch (e) {
      setLocalError(errorMessage(e, 'O assistente não respondeu agora. Você pode montar as etapas à mão.'))
      return null
    }
  }

  const row = (task: Task, index: number) => (
    <TaskRow
      key={task.id}
      task={task}
      today={today}
      index={index}
      expanded={expanded === task.id}
      assistantEnabled={assistant.enabled}
      onToggleExpand={() => setExpanded(expanded === task.id ? null : task.id)}
      onToggleDone={() => (task.done ? void tasks.setDone(task, false) : setConfirm({ kind: 'done', task }))}
      onToggleStep={(stepId) => void tasks.toggleStep(task, stepId)}
      onAddStep={(text) => tasks.addStep(task, text)}
      onRemoveStep={(stepId) => void tasks.removeStep(task, stepId)}
      onFocus={() =>
        navigation.navigate('TimerPlan', {
          preset: { task: task.title.slice(0, 60), minutes: task.estimatedMinutes ?? 25, steps: focusSteps(task), taskId: task.id },
        })
      }
      onEdit={() => setForm({ mode: 'edit', task })}
      onDelete={() => setConfirm({ kind: 'delete', task })}
      onSuggestSteps={() => suggest(task)}
    />
  )

  return (
    <Screen label="KALUANA · TAREFAS" title="Tarefas" onBack={() => navigation.goBack()} error={tasks.error ?? localError}>
      <View style={styles.summary}>
        <Text style={styles.summaryText}>
          {pendingCount === 0 ? 'Nada pendente.' : `${pendingCount} pendente${pendingCount === 1 ? '' : 's'} · ${todayCount} para hoje`}
        </Text>
        {pendingCount > 0 && (
          <Pressable onPress={() => navigation.navigate('DayPlan')} accessibilityRole="button" hitSlop={8} style={styles.planLink}>
            <Icon name="calendar" size={18} />
            <Text style={styles.planLinkText}>Planejar o dia</Text>
          </Pressable>
        )}
      </View>

      <View style={styles.addRow}>
        <TextInput
          value={title}
          onChangeText={changeTitle}
          placeholder="Ex.: estudar amanhã 30min !alta"
          placeholderTextColor={colors.sand}
          accessibilityLabel="Nova tarefa numa frase"
          maxLength={400}
          returnKeyType="done"
          onSubmitEditing={() => void quickAdd()}
          style={styles.addInput}
        />
        <PressableScale onPress={() => void quickAdd()} accessibilityRole="button" accessibilityLabel="Adicionar tarefa" style={styles.addButton}>
          <Icon name="plus" color={colors.white} />
        </PressableScale>
      </View>
      <QuickChips parsed={parsed} onUndo={undo} />
      {aiParsed && <Text style={styles.aiNote}>Interpretado pelo assistente. Confira antes de adicionar.</Text>}
      {offerAssistant && (
        <Pressable onPress={() => void interpret()} disabled={interpreting} accessibilityRole="button" hitSlop={8} style={styles.planLink}>
          <Icon name="compass" size={18} />
          <Text style={styles.planLinkText}>{interpreting ? 'Interpretando…' : 'Interpretar com o assistente'}</Text>
        </Pressable>
      )}
      <Pressable onPress={() => setForm({ mode: 'new' })} accessibilityRole="button" hitSlop={8} style={styles.planLink}>
        <Text style={styles.planLinkText}>Nova tarefa com detalhes (data, duração, microetapas)</Text>
      </Pressable>

      {!tasks.loading && tasks.items.length === 0 && (
        <View style={styles.empty}>
          <Text style={formStyles.itemTitle}>Comece pela próxima coisa a fazer</Text>
          <Text style={formStyles.muted}>Escreva numa frase, como “ligar para a clínica amanhã 10min”. Depois, abra a tarefa para dividir em passos pequenos.</Text>
        </View>
      )}

      {groups.map((g) =>
        g.key === 'done' ? (
          <View key={g.key}>
            <Pressable onPress={() => setShowDone(!showDone)} accessibilityRole="button" accessibilityState={{ expanded: showDone }} style={styles.doneToggle}>
              <Text style={formStyles.sectionTitle}>
                {GROUP_TITLE.done} ({g.tasks.length})
              </Text>
              <Text style={styles.planLinkText}>{showDone ? 'Esconder' : 'Mostrar'}</Text>
            </Pressable>
            {showDone && g.tasks.slice(0, 30).map(row)}
          </View>
        ) : (
          <View key={g.key}>
            <Text style={[formStyles.sectionTitle, g.key === 'overdue' && { color: colors.danger }]}>
              {GROUP_TITLE[g.key]} ({g.tasks.length})
            </Text>
            {g.tasks.map(row)}
          </View>
        ),
      )}

      {form && (
        <TaskFormSheet
          key={form.mode === 'edit' ? form.task.id : 'new'}
          visible
          task={form.mode === 'edit' ? form.task : null}
          onCancel={() => setForm(null)}
          onSave={(t) => void save(t)}
        />
      )}

      <Sheet
        visible={!!confirm}
        title={confirm?.kind === 'delete' ? `Apagar "${confirm.task.title}"?` : `Concluir "${confirm?.task.title ?? ''}"?`}
        confirmLabel={confirm?.kind === 'delete' ? 'Apagar' : 'Concluir'}
        danger={confirm?.kind === 'delete'}
        onCancel={() => setConfirm(null)}
        onConfirm={() => void confirmAction()}
      >
        <Text style={styles.confirmText}>
          {confirm?.kind === 'delete' ? 'As microetapas também serão apagadas. Isso não pode ser desfeito.' : confirm ? doneConfirmation(confirm.task) : ''}
        </Text>
      </Sheet>
    </Screen>
  )
}

const styles = StyleSheet.create({
  aiNote: { fontFamily: fonts.body, fontSize: 12, color: colors.textSecondary, marginTop: spacing[1] },
  summary: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: spacing[4], gap: spacing[3] },
  summaryText: { flex: 1, fontFamily: fonts.body, fontSize: 15, color: colors.textSecondary },
  addRow: { flexDirection: 'row', gap: spacing[2], alignItems: 'center' },
  addInput: { flex: 1, minHeight: 52, borderWidth: 1.5, borderColor: colors.ink, borderRadius: radius.md, paddingHorizontal: spacing[4], fontFamily: fonts.body, fontSize: 17, color: colors.ink, backgroundColor: colors.bgSurface },
  addButton: { width: 52, height: 52, borderRadius: radius.md, backgroundColor: colors.emberBright, alignItems: 'center', justifyContent: 'center' },
  planLink: { flexDirection: 'row', alignItems: 'center', gap: spacing[1], minHeight: 44 },
  planLinkText: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.ink, textDecorationLine: 'underline' },
  empty: { borderWidth: 1, borderStyle: 'dashed', borderColor: colors.sand, borderRadius: radius.lg, padding: spacing[4], gap: spacing[1], marginTop: spacing[5] },
  doneToggle: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 },
  confirmText: { fontFamily: fonts.body, fontSize: 16, lineHeight: 22, color: colors.ink, textAlign: 'center' },
})
