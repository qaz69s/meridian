import { Search, X } from './icons'

interface SearchBoxProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

/** 通用搜索输入框（观测页连接/日志搜索、路由页规则/节点搜索共用） */
export default function SearchBox({ value, onChange, placeholder = '搜索…' }: SearchBoxProps) {
  return (
    <div className="search-box">
      <Search size={16} />
      <input
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        aria-label={placeholder}
      />
      {value && (
        <button type="button" aria-label="清空搜索" onClick={() => onChange('')} className="tap">
          <X size={14} />
        </button>
      )}
    </div>
  )
}
