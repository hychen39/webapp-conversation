import type { RefObject } from 'react'
import { useEffect, useId, useRef } from 'react'
import { ClipboardDocumentIcon, TrashIcon } from '@heroicons/react/24/outline'
import type { EditorProps, OnMount } from '@monaco-editor/react'
import Editor, { loader } from '@monaco-editor/react'
import SplitPane from '@/app/components/base/split-pane'
import Toast from '@/app/components/base/toast'

loader.config({ paths: { vs: '/vs' } })

export interface AnalysisInputs {
  participant_code: string
  faulty_code: string
  error_message: string
}

const fieldClassName = 'flex min-h-0 flex-col gap-1.5 text-sm font-medium text-gray-700'
const inputClassName = 'block min-h-0 w-full rounded-lg border border-gray-300 bg-white p-2 font-mono text-sm font-normal leading-5 text-gray-900 focus:border-primary-600 focus:outline-none'
const textareaClassName = `${inputClassName} resize-none`
const actionClassName = 'inline-flex items-center gap-1 rounded-md border border-gray-300 bg-white px-2 py-1 hover:bg-gray-100'
const alignDeclareLabel = '使 DECLARE 為第一行'

const debugFieldLabels = {
  faulty_code: '有錯誤的程式碼',
  error_message: '錯誤訊息',
}

type DebugField = keyof typeof debugFieldLabels

const codeEditorOptions: EditorProps['options'] = {
  ariaLabel: debugFieldLabels.faulty_code,
  automaticLayout: true,
  lineNumbers: 'on',
  lineNumbersMinChars: 2,
  lineDecorationsWidth: 8,
  fontSize: 14,
  lineHeight: 20,
  padding: { top: 8, bottom: 8 },
  minimap: { enabled: false },
  folding: false,
  scrollBeyondLastLine: false,
  wordWrap: 'off',
  renderLineHighlight: 'none',
  quickSuggestions: false,
  suggestOnTriggerCharacters: false,
  wordBasedSuggestions: 'off',
  autoIndent: 'none',
  autoClosingBrackets: 'never',
  autoClosingQuotes: 'never',
  autoSurround: 'never',
}

const closingQuoteDelimiters: Record<string, string> = {
  '[': ']',
  '{': '}',
  '(': ')',
  '<': '>',
}

function findDeclareLineStart(code: string) {
  // Consume comments and quoted text before checking for a line-leading block keyword.
  const tokens = /--[^\r\n]*|\/\*[\s\S]*?(?:\*\/|$)|\bN?Q'([^\s])|'(?:''|[^'])*(?:'|$)|"(?:""|[^"])*(?:"|$)|(?:^|[\r\n])(?=[\t \uFEFF]*(DECLARE|BEGIN)(?![\p{L}\p{N}_$#]))/giu
  for (let token = tokens.exec(code); token; token = tokens.exec(code)) {
    const [, quoteDelimiter, keyword] = token
    if (keyword) {
      return keyword.toUpperCase() === 'DECLARE' ? tokens.lastIndex : 0
    }
    if (quoteDelimiter) {
      const closingQuote = `${closingQuoteDelimiters[quoteDelimiter] ?? quoteDelimiter}'`
      const closingIndex = code.indexOf(closingQuote, tokens.lastIndex)
      if (closingIndex < 0) { return 0 }
      tokens.lastIndex = closingIndex + closingQuote.length
    }
  }
  return 0
}

interface AnalysisPanelProps {
  inputs: AnalysisInputs
  inputSession: RefObject<number>
  onChange: (field: keyof AnalysisInputs, value: string) => void
}

export default function AnalysisPanel({ inputs, inputSession, onChange }: AnalysisPanelProps) {
  const codeLabelId = useId()
  const codeHintId = useId()
  const errorInputId = useId()
  const codeEditorRef = useRef<Parameters<OnMount>[0] | null>(null)
  const revealCodeStart = useRef(false)
  const fieldRevision = useRef({ faulty_code: 0, error_message: 0 })
  const declareLineStart = findDeclareLineStart(inputs.faulty_code)
  const removedLineCount = declareLineStart
    ? inputs.faulty_code.slice(0, declareLineStart).split(/\r\n?|\n/).length - 1
    : 0

  useEffect(() => {
    if (!revealCodeStart.current) { return }

    revealCodeStart.current = false
    codeEditorRef.current?.setPosition({ lineNumber: 1, column: 1 })
    codeEditorRef.current?.setScrollTop(0)
    codeEditorRef.current?.setScrollLeft(0)
  }, [inputs.faulty_code])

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

  const alignDeclare = () => {
    if (!removedLineCount) { return }

    revealCodeStart.current = true
    changeDebugField('faulty_code', inputs.faulty_code.slice(declareLineStart))
    Toast.notify({ type: 'success', message: `已移除 DECLARE 前的 ${removedLineCount} 行。DECLARE 現在位於第 1 行。` })
  }

  const renderActions = (field: DebugField) => {
    const pasteButton = (
      <button type="button" className={actionClassName} aria-label={`貼上${debugFieldLabels[field]}`} onClick={() => void paste(field)}>
        <ClipboardDocumentIcon aria-hidden="true" className="size-4" />
        貼上
      </button>
    )
    const clearButton = (
      <button type="button" className={actionClassName} aria-label={`清除${debugFieldLabels[field]}`} onClick={() => changeDebugField(field, '')}>
        <TrashIcon aria-hidden="true" className="size-4" />
        清除
      </button>
    )
    if (field === 'faulty_code') {
      return (
        <div className="flex shrink-0 flex-wrap justify-start gap-2">
          {clearButton}
          {pasteButton}
          <button
            type="button"
            className={`${actionClassName} disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white`}
            disabled={!removedLineCount}
            onClick={alignDeclare}
          >
            {alignDeclareLabel}
          </button>
        </div>
      )
    }
    return (
      <div className="flex shrink-0 justify-start gap-2">
        {pasteButton}
        {clearButton}
      </div>
    )
  }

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
              <span id={codeLabelId}>{debugFieldLabels.faulty_code}</span>
              {renderActions('faulty_code')}
              <p id={codeHintId} aria-live="polite" className={removedLineCount ? 'text-amber-800' : undefined}>
                {removedLineCount
                  ? `目前 DECLARE 位於第 ${removedLineCount + 1} 行。可按「${alignDeclareLabel}」移除前面的行，方便對照錯誤訊息中的行號。`
                  : '程式第一行由 declare 或者 begin 開始。'}
              </p>
              <div
                role="group"
                aria-labelledby={codeLabelId}
                aria-describedby={codeHintId}
                className="h-64 min-h-0 overflow-hidden rounded-lg border border-gray-300 bg-white focus-within:border-primary-600 pc:h-auto pc:flex-1"
              >
                <Editor
                  language="sql"
                  value={inputs.faulty_code}
                  options={codeEditorOptions}
                  loading="正在載入程式碼編輯器…"
                  onChange={value => changeDebugField('faulty_code', value ?? '')}
                  onMount={(editor) => {
                    codeEditorRef.current = editor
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
