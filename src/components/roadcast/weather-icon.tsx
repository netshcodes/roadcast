import { CloudLightning, CloudRain, CloudSun, Sun } from 'lucide-react'
import type { WeatherCondition } from '@/trip'

const WEATHER_ICONS = {
  clear: Sun,
  'partly-cloudy': CloudSun,
  rain: CloudRain,
  storm: CloudLightning,
} satisfies Record<WeatherCondition, typeof Sun>

interface WeatherIconProps {
  readonly condition: WeatherCondition
  readonly className?: string
}

export function WeatherIcon({ condition, className }: WeatherIconProps) {
  const Icon = WEATHER_ICONS[condition]
  return <Icon className={className} aria-hidden="true" />
}
