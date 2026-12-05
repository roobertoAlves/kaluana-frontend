import { useEffect, useMemo, useRef } from 'react'
import { createAudioPlayer, setAudioModeAsync } from 'expo-audio'
import type { AudioPlayer } from 'expo-audio'
import type { TimerSound } from '../features/timer/timerSession'
import { FADE_MS, SOUNDS, fadeGain, fadeOutGain, mixLayers } from '../features/sounds/soundscape'
import type { MixLayer, Soundscape } from '../features/sounds/soundscape'

const SOURCES: Record<Soundscape, number> = {
  WHITE: require('../../assets/sounds/white-noise.wav'),
  PINK: require('../../assets/sounds/pink-noise.wav'),
  BROWN: require('../../assets/sounds/brown-noise.wav'),
  RAIN: require('../../assets/sounds/rain.wav'),
  WAVES: require('../../assets/sounds/waves.wav'),
  FIRE: require('../../assets/sounds/fire.wav'),
  FOREST: require('../../assets/sounds/forest.wav'),
}

export const DEFAULT_VOLUME = 0.6
const TICK_MS = 100

export const SOUND_OPTIONS: { value: TimerSound; label: string }[] = [
  { value: 'NONE', label: 'Sem som' },
  ...SOUNDS.map((s) => ({ value: s.value, label: s.label })),
]

interface Playing {
  sound: Soundscape
  player: AudioPlayer
}

const labelOf = (sound: Soundscape) => SOUNDS.find((s) => s.value === sound)?.label ?? 'Som ambiente'

/** Baixa o volume até zero e só então libera o player. Segue depois que a tela sai, por isso fica fora do hook. */
function fadeOutAndRelease(list: Playing[], from: number[], fadeMs: number) {
  const startedAt = Date.now()
  const timer = setInterval(() => {
    const elapsed = Date.now() - startedAt
    const done = elapsed >= fadeMs
    list.forEach((item, i) => {
      try {
        item.player.volume = done ? 0 : from[i] * fadeOutGain(elapsed, fadeMs)
        if (done) {
          item.player.pause()
          item.player.remove()
        }
      } catch {}
    })
    if (done) clearInterval(timer)
  }, TICK_MS)
}

/** Até 2 sons ao mesmo tempo, cada um com o seu volume, com fade de entrada e de saída. */
export function useAmbientMix(layers: MixLayer[], playing: boolean, fadeMs: number = FADE_MS) {
  const latest = useRef(layers)
  const live = useRef<Playing[]>([])
  const startedAt = useRef(0)
  const soundsKey = layers.map((l) => l.sound).join('|')

  useEffect(() => {
    latest.current = layers
    if (live.current.length === 0) return
    const gain = fadeGain(Date.now() - startedAt.current, fadeMs)
    live.current.forEach((item) => {
      const layer = layers.find((l) => l.sound === item.sound)
      if (layer) item.player.volume = layer.volume * gain
    })
  }, [layers, fadeMs])

  useEffect(() => {
    const wanted = latest.current
    if (!playing || wanted.length === 0) return undefined

    setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => {})
    const started: Playing[] = wanted.map((layer) => {
      const player = createAudioPlayer(SOURCES[layer.sound])
      player.loop = true
      player.volume = 0
      player.play()
      return { sound: layer.sound, player }
    })
    try {
      started[0]?.player.setActiveForLockScreen(true, { title: wanted.map((l) => labelOf(l.sound)).join(' + '), artist: 'Kaluanã' })
    } catch {}
    live.current = started
    startedAt.current = Date.now()

    const timer = setInterval(() => {
      const gain = fadeGain(Date.now() - startedAt.current, fadeMs)
      started.forEach((item) => {
        const layer = latest.current.find((l) => l.sound === item.sound)
        if (layer) item.player.volume = layer.volume * gain
      })
      if (gain >= 1) clearInterval(timer)
    }, TICK_MS)

    return () => {
      clearInterval(timer)
      live.current = []
      const from = started.map((item) => {
        try {
          return item.player.volume
        } catch {
          return 0
        }
      })
      try {
        started[0]?.player.setActiveForLockScreen(false)
      } catch {}
      fadeOutAndRelease(started, from, fadeMs)
    }
  }, [soundsKey, playing, fadeMs])
}

/** Um som, com um segundo opcional. Mantém a assinatura antiga para as telas que tocam um som só. */
export function useAmbientSound(sound: TimerSound, playing: boolean, volume: number = DEFAULT_VOLUME, second?: MixLayer | null, fadeMs: number = FADE_MS) {
  const secondSound = second?.sound
  const secondVolume = second?.volume
  const layers = useMemo(
    () => (sound === 'NONE' ? [] : mixLayers(sound, volume, secondSound ? { sound: secondSound, volume: secondVolume ?? DEFAULT_VOLUME } : null)),
    [sound, volume, secondSound, secondVolume],
  )
  useAmbientMix(layers, playing, fadeMs)
}
