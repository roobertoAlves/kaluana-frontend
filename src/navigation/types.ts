import type { TimerSound } from '../types/domain'
import type { Soundscape } from '../features/sounds/soundscape'
import type { StartOptions } from '../features/timer/timerSession'

export type RootStackParamList = {
  SplashIF: undefined
  Splash: undefined
  ProfileSelection: undefined
  Login: undefined
  CheckEmail: { email: string }
  PrimaryRegister: undefined
  ResponsibleRegister: undefined
  ProfessionalRegister: undefined
  Patients: undefined
  Patient: { patientId: string; name: string }
  LoginSuccess: undefined
  Home: undefined
  Profile: undefined
  Settings: undefined
  EventLog: undefined
  Reminders: { preset?: string } | undefined
  CheckIn: undefined
  Contacts: undefined
  Appointments: undefined
  AiConsent: undefined
  Appointment: { id: string }
  Report: { personId?: string } | undefined
  AccessLog: undefined
  EditProfile: undefined
  Tasks: undefined
  DayPlan: undefined
  TimerPlan: { preset?: { task: string; minutes: number; steps?: string[]; taskId?: string; sound?: TimerSound } } | undefined
  TimerSound: { plan: StartOptions }
  Timer: undefined
  TimerDone: undefined
  Sounds: undefined
  Guide: undefined
  DayReview: undefined
  Relax: { sound: Soundscape; minutes: number; volume?: number; second?: { sound: Soundscape; volume: number } }
  Sleep: { sound: Soundscape; minutes: number; volume?: number; second?: { sound: Soundscape; volume: number } }
  ReminderAlert: { title: string; reminderId?: string }
}
