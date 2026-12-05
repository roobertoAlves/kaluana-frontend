import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Image } from 'expo-image'
import { useAuth } from '../../context/AuthContext'
import { avatarSourceUrl } from '../../features/profile/avatarPhoto'
import { getApiBaseUrl } from '../../services/runtimeConfig'
import { Icon } from './Icons'
import { colors, fonts } from '../../styles/tokens'

interface Props {
  name: string
  color: string
  size?: number
  /** Caminho relativo da foto devolvido pela API; sem foto, mostra as iniciais sobre a cor. */
  photoUrl?: string | null
  onEdit?: () => void
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  return ((parts[0]?.[0] ?? '') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase() || '?'
}

export function Avatar({ name, color, size = 96, photoUrl, onEdit }: Props) {
  const { accessToken } = useAuth()
  const light = color === '#F2C94C'
  const uri = accessToken ? avatarSourceUrl(getApiBaseUrl(), photoUrl) : null
  return (
    <View style={{ width: size, height: size }}>
      <View style={[styles.circle, { width: size, height: size, borderRadius: size / 2, backgroundColor: color }]}>
        {uri ? (
          <Image
            source={{ uri, headers: { Authorization: `Bearer ${accessToken}` } }}
            style={{ width: size, height: size, borderRadius: size / 2 }}
            contentFit="cover"
            cachePolicy="memory-disk"
            accessibilityLabel={`Foto de ${name || 'perfil'}`}
          />
        ) : (
          <Text style={[styles.text, { fontSize: size * 0.36, color: light ? colors.ink : colors.white }]}>{initials(name)}</Text>
        )}
      </View>
      {onEdit && (
        <Pressable onPress={onEdit} accessibilityRole="button" accessibilityLabel="Editar perfil" hitSlop={8} style={styles.edit}>
          <Icon name="pencil" size={16} color={colors.white} />
        </Pressable>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  circle: { alignItems: 'center', justifyContent: 'center' },
  text: { fontFamily: fonts.display },
  edit: { position: 'absolute', right: -2, bottom: -2, width: 36, height: 36, borderRadius: 18, backgroundColor: colors.emberBright, borderWidth: 2, borderColor: colors.bgPage, alignItems: 'center', justifyContent: 'center' },
})
