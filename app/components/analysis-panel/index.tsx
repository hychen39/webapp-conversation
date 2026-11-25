import { useId, useRef } from 'react'
import SplitPane from '@/app/components/base/split-pane'

export interface AnalysisInputs {
  participant_code: string
  faulty_code: string
  error_message: string
}

const fieldClassName = 'flex min-h-0 flex-col gap-1.5 text-sm font-medium text-gray-700'
const inputClassName = 'block min-h-0 w-full rounded-lg border border-gray-300 bg-white p-2 font-mono text-sm font-normal leading-5 text-gray-900 focus:border-primary-600 focus:outline-none'
const textareaClassName = `${inputClassName} resize-none`

interface AnalysisPanelProps {
  inputs: AnalysisInputs
  onChange: (inputs: AnalysisInputs) => void
}

export default function AnalysisPanel({ inputs, onChange }: AnalysisPanelProps) {
  const codeInputId = useId()
  const codeHintId = useId()
  const lineNumbersRef = useRef<HTMLDivElement>(null)
  const lineCount = inputs.faulty_code.split(/\r\n?|\n/).length
  const gutterWidth = `calc(${String(lineCount).length}ch + 1rem)`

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
          onChange={event => onChange({ ...inputs, participant_code: event.target.value })}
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
              <label htmlFor={codeInputId}>有錯誤的程式碼</label>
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
                  onChange={event => onChange({ ...inputs, faulty_code: event.target.value })}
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
            <label className={`${fieldClassName} pc:h-full pc:pt-1.5`}>
              錯誤訊息
              <textarea
                className={`${textareaClassName} pc:flex-1`}
                rows={4}
                spellCheck={false}
                required
                value={inputs.error_message}
                onChange={event => onChange({ ...inputs, error_message: event.target.value })}
              />
            </label>
          )}
        />
      </div>
    </aside>
  )
}
