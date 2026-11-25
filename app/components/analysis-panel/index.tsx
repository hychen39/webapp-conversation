import type { RefObject } from 'react'
import { useId, useRef } from 'react'
import { ClipboardDocumentIcon, TrashIcon } from '@heroicons/react/24/outline'
import SplitPane from '@/app/components/base/split-pane'
import Toast from '@/app/components/base/toast'

export interface AnalysisInputs {
  participant_code: string
  faulty_code: string
  error_message: string
}

const fieldClassName = 'flex min-h-0 flex-col gap-1.5 text-sm font-medium text-gray-700'
const inputClassName = 'block min-h-0 w-full rounded-lg border border-gray-300 bg-white p-2 font-mono text-sm font-normal leading-5 text-gray-900 focus:border-primary-600 focus:outline-none'
const textareaClassName = `${inputClassName} resize-none`
const actionClassName = 'inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2 py-1 hover:bg-gray-100'

const debugFieldLabels = {
  faulty_code: '有錯誤的程式碼',
  error_message: '錯誤訊息',
}

type DebugField = keyof typeof debugFieldLabels

interface AnalysisPanelProps {
  inputs: AnalysisInputs
  inputSession: RefObject<number>
  onChange: (field: keyof AnalysisInputs, value: string) => void
}

export default function AnalysisPanel({ inputs, inputSession, onChange }: AnalysisPanelProps) {
  const codeInputId = useId()
  const codeHintId = useId()
  const errorInputId = useId()
  const lineNumbersRef = useRef<HTMLDivElement>(null)
  const fieldRevision = useRef({ faulty_code: 0, error_message: 0 })
  const lineCount = inputs.faulty_code.split(/\r\n?|\n/).length
  const gutterWidth = `calc(${String(lineCount).length}ch + 1rem)`

  const changeDebugField = (field: DebugField, value: string) => {
    fieldRevision.current[field]++
    onChange(field, value)
  }

  const paste = async (field: DebugField) => {
    const session = inputSession.current
    const revision = ++fieldRevision.current[field]
    const isCurrent = () => session === inputSession.current && revision === fieldRevision.current[field]

    let text: string
    try {
      text = await navigator.clipboard.readText()
    }
    catch {
      if (isCurrent()) {
        Toast.notify({ type: 'warning', message: '無法讀取剪貼簿，請在欄位內手動貼上。' })
      }
      return
    }

    if (!isCurrent()) { return }
    if (!text.trim()) {
      Toast.notify({ type: 'warning', message: '剪貼簿沒有可貼上的文字，請先複製文字。' })
      return
    }
    onChange(field, text)
  }

  const renderActions = (field: DebugField) => (
    <div className="flex shrink-0 justify-end gap-2">
      <button type="button" className={actionClassName} aria-label={`貼上${debugFieldLabels[field]}`} onClick={() => void paste(field)}>
        <ClipboardDocumentIcon aria-hidden="true" className="size-4" />
        貼上
      </button>
      <button type="button" className={actionClassName} aria-label={`清除${debugFieldLabels[field]}`} onClick={() => changeDebugField(field, '')}>
        <TrashIcon aria-hidden="true" className="size-4" />
        清除
      </button>
    </div>
  )

  return (
    <aside className="flex min-h-0 min-w-0 flex-col gap-3 border-b border-gray-200 bg-gray-50 p-4 pc:h-full pc:border-b-0">
      <label className={`${fieldClassName} shrink-0`}>
        受測者代碼
        <input
          type="text"
          name="participant_code"
          className={inputClassName}
          required
          value={inputs.participant_code}
          onChange={event => onChange('participant_code', event.target.value)}
        />
      </label>
      <div className="min-h-0 pc:flex-1">
        <SplitPane
          direction="column"
          label="調整程式碼與錯誤訊息高度"
          initialPercent={75}
          minPercent={40}
          maxPercent={80}
          first={(
            <div className={`${fieldClassName} pc:h-full pc:pb-1.5`}>
              <label htmlFor={codeInputId}>{debugFieldLabels.faulty_code}</label>
              {renderActions('faulty_code')}
              <p id={codeHintId}>程式第一行由 declare 或者 begin 開始。</p>
              <div className="relative min-h-0 pc:flex-1">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-px left-px select-none overflow-hidden rounded-l-[7px] border-r border-gray-200 bg-gray-50 font-mono text-sm font-normal leading-5 text-gray-500"
                  style={{ width: gutterWidth }}
                >
                  <div ref={lineNumbersRef} className="p-2 text-right">
                    {Array.from({ length: lineCount }, (_, index) => (
                      <div key={index + 1}>{index + 1}</div>
                    ))}
                  </div>
                </div>
                <textarea
                  id={codeInputId}
                  aria-describedby={codeHintId}
                  className={`${textareaClassName} pc:h-full`}
                  style={{ paddingInlineStart: `calc(${gutterWidth} + 0.5rem)` }}
                  rows={12}
                  spellCheck={false}
                  required
                  wrap="off"
                  value={inputs.faulty_code}
                  onChange={event => changeDebugField('faulty_code', event.target.value)}
                  onScroll={(event) => {
                    if (lineNumbersRef.current) {
                      lineNumbersRef.current.style.transform = `translateY(-${event.currentTarget.scrollTop}px)`
                    }
                  }}
                />
              </div>
            </div>
          )}
          second={(
            <div className={`${fieldClassName} pc:h-full pc:pt-1.5`}>
              <label htmlFor={errorInputId}>{debugFieldLabels.error_message}</label>
              {renderActions('error_message')}
              <textarea
                id={errorInputId}
                className={`${textareaClassName} pc:flex-1`}
                rows={4}
                spellCheck={false}
                required
                value={inputs.error_message}
                onChange={event => changeDebugField('error_message', event.target.value)}
              />
            </div>
          )}
        />
      </div>
    </aside>
  )
}
