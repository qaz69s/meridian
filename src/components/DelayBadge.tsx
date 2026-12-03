import { delayLevel, formatDelay } from '@/utils/format'

interface DelayBadgeProps {
  delay: number | undefined | null
  testing?: boolean
}

/** 延迟徽章：按颜色分级显示（绿/黄/红/灰） */
export default function DelayBadge({ delay, testing }: DelayBadgeProps) {
  if (testing) return <span className="badge unknown testing">测速中</span>
  const level = delayLevel(delay)
  // key 随数值变化，新结果出现时有一次轻微的弹入
  return (
    <span key={`${delay}`} className={`badge ${level} badge-in`}>
      {formatDelay(delay)}
    </span>
  )
}
