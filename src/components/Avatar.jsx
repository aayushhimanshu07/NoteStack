import { getAvatarColor } from '../utils/helpers'

export default function Avatar({ username = '?', size = 'md', className = '' }) {
  const letter = (username || '?').charAt(0).toUpperCase()
  const color = getAvatarColor(username)

  const sizes = {
    sm: 'w-8 h-8 text-sm',
    md: 'w-10 h-10 text-base',
    lg: 'w-16 h-16 text-2xl',
    xl: 'w-24 h-24 text-4xl',
  }

  return (
    <div
      className={`${sizes[size] || sizes.md} rounded-full flex items-center justify-center font-display font-bold text-white shrink-0 ${className}`}
      style={{ backgroundColor: color }}
      aria-hidden="true"
    >
      {letter}
    </div>
  )
}
