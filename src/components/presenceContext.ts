import { createContext, useContext } from 'react'

export const LeavingContext = createContext(false)

/** 子组件读取自己是否处于离场动画中（例如给弹窗加 .leaving） */
export function useLeaving() {
  return useContext(LeavingContext)
}
