import { useCallback, useEffect, useState } from 'react'
import { StatusBar } from 'expo-status-bar'
import * as SplashScreenModule from 'expo-splash-screen'
import { QueryClientProvider } from '@tanstack/react-query'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { NavigationContainer, createNavigationContainerRef } from '@react-navigation/native'
import { createNativeStackNavigator } from '@react-navigation/native-stack'
import {
  useFonts as useSpaceGrotesk,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk'
import {
  useFonts as useAtkinson,
  AtkinsonHyperlegible_400Regular,
  AtkinsonHyperlegible_400Regular_Italic,
  AtkinsonHyperlegible_700Bold,
} from '@expo-google-fonts/atkinson-hyperlegible'

import type { RootStackParamList } from './src/navigation/types'
import { AuthProvider } from './src/context/AuthProvider'
import { queryClient } from './src/services/queryClient'
import { initRuntimeConfig } from './src/services/runtimeConfig'
import { hasSeenIntro } from './src/services/introFlag'

import { SplashIFScreen } from './src/screens/SplashIFScreen/SplashIFScreen'
import { SplashScreen } from './src/screens/SplashScreen/SplashScreen'
import { ProfileSelectionScreen } from './src/screens/ProfileSelectionScreen/ProfileSelectionScreen'
import { LoginScreen } from './src/screens/LoginScreen/LoginScreen'
import { CheckEmailScreen } from './src/screens/CheckEmailScreen/CheckEmailScreen'
import { PrimaryRegisterScreen } from './src/screens/PrimaryRegisterScreen/PrimaryRegisterScreen'
import { ResponsibleRegisterScreen } from './src/screens/ResponsibleRegisterScreen/ResponsibleRegisterScreen'
import { LoginSuccessScreen } from './src/screens/LoginSuccessScreen/LoginSuccessScreen'
import { HomeScreen } from './src/screens/HomeScreen/HomeScreen'
import { ProfileScreen } from './src/screens/ProfileScreen/ProfileScreen'
import { SettingsScreen } from './src/screens/SettingsScreen/SettingsScreen'
import { EventLogScreen } from './src/screens/EventLogScreen/EventLogScreen'
import { RemindersScreen } from './src/screens/RemindersScreen/RemindersScreen'
import { CheckInScreen } from './src/screens/CheckInScreen/CheckInScreen'
import { ProfessionalRegisterScreen } from './src/screens/ProfessionalRegisterScreen/ProfessionalRegisterScreen'
import { PatientsScreen } from './src/screens/PatientsScreen/PatientsScreen'
import { PatientScreen } from './src/screens/PatientScreen/PatientScreen'
import { useAuth } from './src/context/AuthContext'
import { AiConsentScreen } from './src/screens/AiConsentScreen/AiConsentScreen'
import { ContactsScreen } from './src/screens/ContactsScreen/ContactsScreen'
import { AppointmentsScreen } from './src/screens/AppointmentsScreen/AppointmentsScreen'
import { AppointmentScreen } from './src/screens/AppointmentScreen/AppointmentScreen'
import { ReportScreen } from './src/screens/ReportScreen/ReportScreen'
import { AccessLogScreen } from './src/screens/AccessLogScreen/AccessLogScreen'
import { TasksScreen } from './src/screens/TasksScreen/TasksScreen'
import { DayPlanScreen } from './src/screens/DayPlanScreen/DayPlanScreen'
import { EditProfileScreen } from './src/screens/EditProfileScreen/EditProfileScreen'
import { TimerPlanScreen } from './src/screens/TimerPlanScreen/TimerPlanScreen'
import { TimerScreen } from './src/screens/TimerScreen/TimerScreen'
import { TimerSoundScreen } from './src/screens/TimerSoundScreen/TimerSoundScreen'
import { TimerDoneScreen } from './src/screens/TimerDoneScreen/TimerDoneScreen'
import { SoundsScreen } from './src/screens/SoundsScreen/SoundsScreen'
import { RelaxScreen } from './src/screens/RelaxScreen/RelaxScreen'
import { GuideScreen } from './src/screens/GuideScreen/GuideScreen'
import { SleepScreen } from './src/screens/SleepScreen/SleepScreen'
import { DayReviewScreen } from './src/screens/DayReviewScreen/DayReviewScreen'
import { ReminderAlertScreen } from './src/screens/ReminderAlertScreen/ReminderAlertScreen'
import { TimerProvider } from './src/context/TimerContext'
import { getInitialTap, listenNotificationTaps } from './src/services/notifications'
import type { NotificationTap } from './src/services/notifications'

SplashScreenModule.preventAutoHideAsync().catch(() => {})

const Stack = createNativeStackNavigator<RootStackParamList>()
const navRef = createNavigationContainerRef<RootStackParamList>()

function openFromTap(t: NotificationTap) {
  if (!navRef.isReady()) return
  if (t.kind === 'session') navRef.navigate('TimerDone')
  else navRef.navigate('ReminderAlert', { title: t.title, reminderId: t.reminderId })
}

function goToLogin() {
  if (navRef.isReady()) navRef.reset({ index: 0, routes: [{ name: 'Login' }] })
}

function RoleHome(props: React.ComponentProps<typeof HomeScreen>) {
  const { user } = useAuth()
  return user?.role === 'PROFESSIONAL' ? <PatientsScreen {...(props as unknown as React.ComponentProps<typeof PatientsScreen>)} /> : <HomeScreen {...props} />
}

export default function App() {
  const [configReady, setConfigReady] = useState(false)
  const [introSeen, setIntroSeen] = useState(false)

  const [spaceGroteskLoaded] = useSpaceGrotesk({ SpaceGrotesk_500Medium, SpaceGrotesk_700Bold })
  const [atkinsonLoaded] = useAtkinson({
    AtkinsonHyperlegible_400Regular,
    AtkinsonHyperlegible_400Regular_Italic,
    AtkinsonHyperlegible_700Bold,
  })

  useEffect(() => {
    Promise.all([initRuntimeConfig(), hasSeenIntro().then(setIntroSeen)]).finally(() => setConfigReady(true))
  }, [])

  useEffect(() => {
    const off = listenNotificationTaps(openFromTap)
    return off
  }, [])

  const appReady = configReady && spaceGroteskLoaded && atkinsonLoaded

  const onLayoutRootView = useCallback(() => {
    if (appReady) {
      SplashScreenModule.hideAsync().catch(() => {})
    }
  }, [appReady])

  if (!appReady) {
    return null
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }} onLayout={onLayoutRootView}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
        <AuthProvider onExpired={goToLogin}>
          <TimerProvider>
          <NavigationContainer
            ref={navRef}
            onReady={() => {
              void getInitialTap().then((t) => t && openFromTap(t))
            }}
          >
            <StatusBar style="dark" />
            <Stack.Navigator
              initialRouteName={process.env.EXPO_PUBLIC_DEV_HOME === '1' ? 'Home' : introSeen ? 'Splash' : 'SplashIF'}
              screenOptions={{ headerShown: false, animation: 'fade' }}
            >
              <Stack.Screen name="SplashIF" component={SplashIFScreen} />
              <Stack.Screen name="Splash" component={SplashScreen} />
              <Stack.Screen name="ProfileSelection" component={ProfileSelectionScreen} />
              <Stack.Screen name="Login" component={LoginScreen} />
              <Stack.Screen name="CheckEmail" component={CheckEmailScreen} />
              <Stack.Screen name="PrimaryRegister" component={PrimaryRegisterScreen} />
              <Stack.Screen name="ResponsibleRegister" component={ResponsibleRegisterScreen} />
              <Stack.Screen name="ProfessionalRegister" component={ProfessionalRegisterScreen} />
              <Stack.Screen name="Patient" component={PatientScreen} />
              <Stack.Screen name="LoginSuccess" component={LoginSuccessScreen} />
              <Stack.Screen name="Home" component={RoleHome} />
              <Stack.Screen name="Profile" component={ProfileScreen} />
              <Stack.Screen name="Settings" component={SettingsScreen} />
              <Stack.Screen name="EventLog" component={EventLogScreen} />
              <Stack.Screen name="Reminders" component={RemindersScreen} />
              <Stack.Screen name="CheckIn" component={CheckInScreen} />
              <Stack.Screen name="Contacts" component={ContactsScreen} />
              <Stack.Screen name="AiConsent" component={AiConsentScreen} />
              <Stack.Screen name="Appointments" component={AppointmentsScreen} />
              <Stack.Screen name="Appointment" component={AppointmentScreen} />
              <Stack.Screen name="Report" component={ReportScreen} />
              <Stack.Screen name="AccessLog" component={AccessLogScreen} />
              <Stack.Screen name="Tasks" component={TasksScreen} />
              <Stack.Screen name="DayPlan" component={DayPlanScreen} />
              <Stack.Screen name="EditProfile" component={EditProfileScreen} />
              <Stack.Screen name="TimerPlan" component={TimerPlanScreen} />
              <Stack.Screen name="TimerSound" component={TimerSoundScreen} />
              <Stack.Screen name="Timer" component={TimerScreen} />
              <Stack.Screen name="TimerDone" component={TimerDoneScreen} />
              <Stack.Screen name="Sounds" component={SoundsScreen} />
              <Stack.Screen name="Relax" component={RelaxScreen} />
              <Stack.Screen name="Guide" component={GuideScreen} />
              <Stack.Screen name="Sleep" component={SleepScreen} />
              <Stack.Screen name="DayReview" component={DayReviewScreen} />
              <Stack.Screen name="ReminderAlert" component={ReminderAlertScreen} />
            </Stack.Navigator>
          </NavigationContainer>
          </TimerProvider>
        </AuthProvider>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
