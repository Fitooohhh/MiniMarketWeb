/* eslint-disable react/prop-types */
import { useEffect, useState } from 'react'
import { Bot, Loader2, RefreshCw, Send, Sparkles, User } from 'lucide-react'
import toast from 'react-hot-toast'
import { askAssistant } from '../lib/assistantService'

const initialMessages = {
  admin: {
    text: 'Hola. Soy el asistente inteligente de MiniMarket. Puedo analizar ventas, inventario, proveedores y órdenes de compra.',
    suggestions: ['¿Qué productos debo reponer?', '¿Qué productos tienen baja rotación?', 'Dame un resumen de ventas'],
  },
  cliente: {
    text: 'Hola. Puedo ayudarte a buscar productos, revisar promociones, pedidos, devoluciones y puntos de lealtad.',
    suggestions: ['¿Qué promociones hay?', '¿Dónde está mi pedido?', 'Quiero buscar arroz'],
  },
}

const splitTableRow = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((cell) => cell.trim())
const isTableRow = (line) => /^\s*\|.*\|\s*$/.test(line)
const isTableSeparator = (line) => /^\s*\|?(?:\s*:?-{3,}:?\s*\|)+\s*$/.test(line)

const renderInlineMarkdown = (text, prefix = 'inline') => text
  .split(/(\*\*.*?\*\*|`.*?`)/g)
  .filter(Boolean)
  .map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={`${prefix}-bold-${index}`}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={`${prefix}-code-${index}`} className="rounded bg-gray-100 dark:bg-gray-800 px-1 py-0.5 text-xs">{part.slice(1, -1)}</code>
    }
    return <span key={`${prefix}-text-${index}`}>{part}</span>
  })

const renderAssistantText = (text) => {
  const lines = String(text || '').split(/\r?\n/)
  const content = []
  let index = 0

  while (index < lines.length) {
    const line = lines[index]
    if (!line.trim() || /^\s*---+\s*$/.test(line)) {
      index += 1
      continue
    }

    if (isTableRow(line) && isTableSeparator(lines[index + 1] || '')) {
      const headers = splitTableRow(line)
      index += 2
      const rows = []
      while (index < lines.length && isTableRow(lines[index])) {
        rows.push(splitTableRow(lines[index]))
        index += 1
      }

      content.push(
        <div key={`table-${index}`} className="my-3 overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-600">
          <table className="min-w-full text-left text-xs">
            <thead className="bg-gray-100 dark:bg-gray-800">
              <tr>{headers.map((header, cellIndex) => <th key={`header-${cellIndex}`} className="whitespace-nowrap px-3 py-2 font-semibold">{renderInlineMarkdown(header, `header-${cellIndex}`)}</th>)}</tr>
            </thead>
            <tbody>
              {rows.map((row, rowIndex) => (
                <tr key={`row-${rowIndex}`} className="border-t border-gray-200 dark:border-gray-600">
                  {headers.map((_, cellIndex) => <td key={`cell-${rowIndex}-${cellIndex}`} className="px-3 py-2 align-top">{renderInlineMarkdown(row[cellIndex] || '', `cell-${rowIndex}-${cellIndex}`)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
      continue
    }

    const heading = line.match(/^\s*#{1,4}\s+(.*)$/)
    if (heading) {
      content.push(<h4 key={`heading-${index}`} className="mt-3 font-bold text-gray-900 dark:text-white">{renderInlineMarkdown(heading[1], `heading-${index}`)}</h4>)
      index += 1
      continue
    }

    const unordered = line.match(/^\s*[-*]\s+(.*)$/)
    if (unordered) {
      const items = []
      while (index < lines.length) {
        const item = lines[index].match(/^\s*[-*]\s+(.*)$/)
        if (!item) break
        items.push(item[1])
        index += 1
      }
      content.push(<ul key={`list-${index}`} className="my-2 list-disc space-y-1 pl-5">{items.map((item, itemIndex) => <li key={`item-${itemIndex}`}>{renderInlineMarkdown(item, `item-${itemIndex}`)}</li>)}</ul>)
      continue
    }

    const ordered = line.match(/^\s*\d+[.)]\s+(.*)$/)
    if (ordered) {
      const items = []
      while (index < lines.length) {
        const item = lines[index].match(/^\s*\d+[.)]\s+(.*)$/)
        if (!item) break
        items.push(item[1])
        index += 1
      }
      content.push(<ol key={`ordered-${index}`} className="my-2 list-decimal space-y-1 pl-5">{items.map((item, itemIndex) => <li key={`ordered-item-${itemIndex}`}>{renderInlineMarkdown(item, `ordered-item-${itemIndex}`)}</li>)}</ol>)
      continue
    }

    const paragraph = []
    while (index < lines.length && lines[index].trim() && !isTableRow(lines[index]) && !/^\s*#{1,4}\s+/.test(lines[index]) && !/^\s*[-*]\s+/.test(lines[index]) && !/^\s*\d+[.)]\s+/.test(lines[index])) {
      paragraph.push(lines[index].trim())
      index += 1
    }
    content.push(<p key={`paragraph-${index}`} className="my-2">{renderInlineMarkdown(paragraph.join(' '), `paragraph-${index}`)}</p>)
  }

  return content
}

export default function SmartAssistant({ mode = 'cliente', profile }) {
  const [messages, setMessages] = useState([{ role: 'assistant', text: initialMessages[mode].text }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    setMessages([{ role: 'assistant', text: initialMessages[mode].text }])
    setInput('')
  }, [mode])

  const ask = async (question) => {
    const cleanQuestion = question.trim()
    if (!cleanQuestion || loading) return

    setInput('')
    setMessages((current) => [...current, { role: 'user', text: cleanQuestion }])
    setLoading(true)

    try {
      const answer = await askAssistant({
        mode,
        question: cleanQuestion,
        profile,
        history: messages.slice(-8).map((message) => ({
          role: message.role,
          content: message.text,
        })),
      })
      setMessages((current) => [...current, { role: 'assistant', text: answer }])
    } catch (error) {
      console.error('Error en el asistente:', error)
      const errorMessage = error instanceof Error && error.message
        ? error.message
        : 'No se pudo consultar la información. Intenta nuevamente.'
      toast.error(errorMessage)
      setMessages((current) => [...current, {
        role: 'assistant',
        text: errorMessage,
      }])
    } finally {
      setLoading(false)
    }
  }

  const reset = () => {
    setMessages([{ role: 'assistant', text: initialMessages[mode].text }])
    setInput('')
  }

  const suggestions = initialMessages[mode].suggestions
  const title = mode === 'admin' ? 'Asistente IA para administración' : 'Asistente de compras'
  const subtitle = mode === 'admin'
    ? 'Analiza los datos del negocio y recomienda acciones.'
    : 'Encuentra productos y consulta la información de tu cuenta.'

  return (
    <div className="rounded-2xl border border-blue-100 dark:border-blue-900/40 bg-gradient-to-br from-blue-50 via-white to-indigo-50 dark:from-gray-900 dark:via-gray-800 dark:to-blue-950/30 overflow-hidden">
      <div className="flex items-center justify-between gap-4 p-5 border-b border-blue-100 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-blue-600 text-white shadow-lg">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
              {title}
              <Sparkles className="w-4 h-4 text-indigo-500" />
            </h2>
            <p className="text-sm text-gray-600 dark:text-gray-400">{subtitle}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={reset}
          className="p-2 rounded-lg text-gray-500 hover:bg-white dark:hover:bg-gray-700 transition-colors"
          title="Limpiar conversación"
        >
          <RefreshCw className="w-5 h-5" />
        </button>
      </div>

      <div className="p-5 space-y-4">
        <div className="space-y-3 max-h-[460px] overflow-y-auto pr-1">
          {messages.map((message, index) => (
            <div key={`${message.role}-${index}`} className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {message.role === 'assistant' && (
                <div className="w-8 h-8 shrink-0 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 flex items-center justify-center">
                  <Bot className="w-4 h-4" />
                </div>
              )}
              <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-6 ${
                message.role === 'user'
                  ? 'bg-blue-600 text-white rounded-br-sm'
                  : 'bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 shadow-sm rounded-bl-sm'
              }`}>
                {message.role === 'assistant' ? renderAssistantText(message.text) : message.text}
              </div>
              {message.role === 'user' && (
                <div className="w-8 h-8 shrink-0 rounded-full bg-gray-200 dark:bg-gray-600 text-gray-600 dark:text-gray-200 flex items-center justify-center">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>
          ))}
          {loading && (
            <div className="flex gap-3 items-center text-sm text-gray-500 dark:text-gray-400">
              <div className="w-8 h-8 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div className="bg-white dark:bg-gray-700 rounded-2xl px-4 py-3 flex items-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Consultando datos...
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => ask(suggestion)}
              disabled={loading}
              className="text-xs px-3 py-2 rounded-full border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/40 disabled:opacity-50"
            >
              {suggestion}
            </button>
          ))}
        </div>

        <form onSubmit={(event) => { event.preventDefault(); ask(input) }} className="flex gap-2">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Escribe tu pregunta..."
            disabled={loading}
            className="flex-1 rounded-xl border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-4 py-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-4 rounded-xl bg-blue-600 text-white hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            title="Enviar pregunta"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
        <p className="text-xs text-gray-500 dark:text-gray-400">
          IA conectada a los datos permitidos para tu rol. Puede conversar, pero no realiza compras ni modifica información automáticamente.
        </p>
      </div>
    </div>
  )
}
