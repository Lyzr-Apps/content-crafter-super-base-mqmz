'use client'

import React, { useState, useEffect, useCallback } from 'react'
import { callAIAgent, type AIAgentResponse } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import { Skeleton } from '@/components/ui/skeleton'
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet'
import { KnowledgeBaseUpload } from '@/components/KnowledgeBaseUpload'
import { FaXTwitter, FaLinkedinIn, FaDiscord } from 'react-icons/fa6'
import { FiEdit3, FiRefreshCw, FiCopy, FiCheck, FiZap, FiLoader, FiAlertCircle, FiInfo } from 'react-icons/fi'

const AGENT_ID = '699eed4bad9cde16fe175fee'
const RAG_ID = '699eed20a098de59fa3f5ec5'

const THEME_VARS = {
  '--background': '30 40% 98%',
  '--foreground': '20 40% 10%',
  '--card': '30 40% 96%',
  '--card-foreground': '20 40% 10%',
  '--primary': '24 95% 53%',
  '--primary-foreground': '30 40% 98%',
  '--secondary': '30 35% 92%',
  '--secondary-foreground': '20 40% 15%',
  '--accent': '12 80% 50%',
  '--accent-foreground': '30 40% 98%',
  '--muted': '30 30% 90%',
  '--muted-foreground': '20 25% 45%',
  '--border': '30 35% 88%',
  '--input': '30 30% 80%',
  '--ring': '24 95% 53%',
  '--destructive': '0 84% 60%',
} as React.CSSProperties

interface ContentState {
  twitter: string
  linkedin: string
  discord: string
}

interface PlatformState {
  twitter: boolean
  linkedin: boolean
  discord: boolean
}

type PlatformKey = 'twitter' | 'linkedin' | 'discord'

const SAMPLE_CONTENT: ContentState = {
  twitter: "Most people overcomplicate their morning routine.\n\nHere's what actually works:\n\n1. Wake up at the same time daily\n2. Move your body for 10 min\n3. Write 3 priorities for the day\n4. Start the hardest task first\n\nNo cold plunges. No journaling for hours.\n\nSimple beats complex every time.",
  linkedin: "I spent 3 years perfecting my morning routine.\n\nThen I realized I was doing it all wrong.\n\nHere's what I learned:\n\nThe best morning routine isn't about adding more habits. It's about removing friction from the ones that matter.\n\nI used to:\n- Wake at 5am (exhausted)\n- Journal for 30 min (procrastinating)\n- Cold plunge (dreading it)\n- Meditate for 20 min (falling asleep)\n\nNow I:\n- Wake at a consistent time (rested)\n- Move for 10 min (energized)\n- Write 3 priorities (focused)\n- Start immediately (productive)\n\nThe difference? I went from a 2-hour routine I dreaded to a 30-minute routine I actually do.\n\nSimplicity is the ultimate sophistication.\n\nWhat's one habit you've simplified recently?",
  discord: "yo so i've been experimenting with my morning routine and honestly the biggest unlock was making it simpler not harder\n\nlike everyone's out here doing cold plunges and 2hr morning routines and i just... wake up, move for 10 min, write down 3 things i need to do, and start working on the hardest one\n\nthat's it. that's the whole routine.\n\nwent from dreading mornings to actually being productive before 9am. sometimes less really is more"
}

function parseAgentResponse(result: AIAgentResponse): ContentState {
  const agentResult = result?.response?.result
  let parsed = agentResult

  if (typeof agentResult === 'string') {
    try {
      parsed = JSON.parse(agentResult)
    } catch {
      const jsonMatch = agentResult.match(/\{[\s\S]*\}/)
      if (jsonMatch) {
        try {
          parsed = JSON.parse(jsonMatch[0])
        } catch {
          // fallback
        }
      }
    }
  }

  return {
    twitter: parsed?.twitter ?? '',
    linkedin: parsed?.linkedin ?? '',
    discord: parsed?.discord ?? '',
  }
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

const PLATFORM_CONFIG: Record<PlatformKey, {
  name: string
  icon: React.ReactNode
  emptyTip: string
  accentClass: string
  accentBorder: string
}> = {
  twitter: {
    name: 'Twitter / X',
    icon: <FaXTwitter className="w-4 h-4" />,
    emptyTip: 'Your Twitter hook will appear here. Short, punchy, and attention-grabbing.',
    accentClass: 'from-zinc-800/5 to-zinc-600/5',
    accentBorder: 'border-zinc-300/40',
  },
  linkedin: {
    name: 'LinkedIn',
    icon: <FaLinkedinIn className="w-4 h-4" />,
    emptyTip: 'Your LinkedIn post will appear here. Story-driven with a clear takeaway.',
    accentClass: 'from-blue-500/5 to-blue-400/5',
    accentBorder: 'border-blue-300/30',
  },
  discord: {
    name: 'Discord',
    icon: <FaDiscord className="w-4 h-4" />,
    emptyTip: 'Your Discord message will appear here. Casual, conversational, and engaging.',
    accentClass: 'from-indigo-500/5 to-purple-400/5',
    accentBorder: 'border-indigo-300/30',
  },
}

function PlatformToggle({
  platform,
  active,
  onToggle,
}: {
  platform: PlatformKey
  active: boolean
  onToggle: () => void
}) {
  const config = PLATFORM_CONFIG[platform]
  return (
    <button
      onClick={onToggle}
      className={cn(
        'flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-all duration-200',
        active
          ? 'bg-primary text-primary-foreground shadow-md'
          : 'bg-secondary text-muted-foreground hover:bg-secondary/80'
      )}
      style={active ? { backgroundColor: 'hsl(24 95% 53%)', color: 'hsl(30 40% 98%)' } : undefined}
    >
      {config.icon}
      {config.name}
    </button>
  )
}

function PlatformCard({
  platform,
  content,
  generating,
  regenerating,
  copied,
  hasGenerated,
  showSample,
  onContentChange,
  onRegenerate,
  onCopy,
}: {
  platform: PlatformKey
  content: string
  generating: boolean
  regenerating: boolean
  copied: boolean
  hasGenerated: boolean
  showSample: boolean
  onContentChange: (value: string) => void
  onRegenerate: () => void
  onCopy: () => void
}) {
  const config = PLATFORM_CONFIG[platform]
  const displayContent = showSample && !hasGenerated ? SAMPLE_CONTENT[platform] : content
  const charCount = displayContent?.length ?? 0
  const isLoading = generating || regenerating

  return (
    <div
      className={cn(
        'relative overflow-hidden transition-all duration-300',
        config.accentBorder
      )}
      style={{
        backdropFilter: 'blur(16px)',
        background: 'rgba(255,255,255,0.75)',
        border: '1px solid rgba(255,255,255,0.18)',
        borderRadius: '0.875rem',
        boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
      }}
    >
      <div className={cn('absolute inset-0 bg-gradient-to-br opacity-60 pointer-events-none', config.accentClass)} />
      <div className="relative">
        <div className="flex items-center justify-between px-5 py-3 border-b" style={{ borderColor: 'hsl(30 35% 88%)' }}>
          <div className="flex items-center gap-2">
            <span className="text-foreground">{config.icon}</span>
            <span className="font-medium text-sm" style={{ color: 'hsl(20 40% 10%)' }}>{config.name}</span>
          </div>
          <div className="flex items-center gap-2">
            {platform === 'twitter' && (hasGenerated || showSample) && (
              <Badge
                variant="outline"
                className={cn(
                  'text-xs font-mono tabular-nums',
                  charCount <= 280 ? 'text-green-600 border-green-300' :
                  charCount <= 300 ? 'text-yellow-600 border-yellow-300' :
                  'text-red-600 border-red-300'
                )}
              >
                {charCount}/280
              </Badge>
            )}
            {(hasGenerated || showSample) && (
              <>
                <button
                  onClick={onRegenerate}
                  disabled={isLoading}
                  className="p-1.5 rounded-md hover:bg-black/5 transition-colors disabled:opacity-40"
                  title="Regenerate"
                >
                  <FiRefreshCw className={cn('w-3.5 h-3.5', regenerating && 'animate-spin')} style={{ color: 'hsl(20 25% 45%)' }} />
                </button>
                <button
                  onClick={onCopy}
                  disabled={!displayContent}
                  className="p-1.5 rounded-md hover:bg-black/5 transition-colors disabled:opacity-40"
                  title="Copy to clipboard"
                >
                  {copied ? (
                    <FiCheck className="w-3.5 h-3.5 text-green-600" />
                  ) : (
                    <FiCopy className="w-3.5 h-3.5" style={{ color: 'hsl(20 25% 45%)' }} />
                  )}
                </button>
              </>
            )}
          </div>
        </div>

        <div className="p-5">
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-4 w-full" style={{ backgroundColor: 'hsl(30 30% 90%)' }} />
              <Skeleton className="h-4 w-5/6" style={{ backgroundColor: 'hsl(30 30% 90%)' }} />
              <Skeleton className="h-4 w-4/6" style={{ backgroundColor: 'hsl(30 30% 90%)' }} />
              <Skeleton className="h-4 w-3/4" style={{ backgroundColor: 'hsl(30 30% 90%)' }} />
              <Skeleton className="h-4 w-2/3" style={{ backgroundColor: 'hsl(30 30% 90%)' }} />
            </div>
          ) : (hasGenerated || showSample) && displayContent ? (
            <textarea
              value={displayContent}
              onChange={(e) => onContentChange(e.target.value)}
              className="w-full min-h-[180px] bg-transparent border-none outline-none resize-none text-sm leading-relaxed"
              style={{
                color: 'hsl(20 40% 10%)',
                letterSpacing: '-0.01em',
                lineHeight: '1.55',
              }}
            />
          ) : (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <span className="mb-3 opacity-30">{config.icon}</span>
              <p className="text-sm" style={{ color: 'hsl(20 25% 45%)' }}>
                {config.emptyTip}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function AgentStatusSection({ activeAgentId, generating }: { activeAgentId: string | null; generating: boolean }) {
  return (
    <div
      className="mt-6 p-4"
      style={{
        backdropFilter: 'blur(16px)',
        background: 'rgba(255,255,255,0.6)',
        border: '1px solid rgba(255,255,255,0.18)',
        borderRadius: '0.875rem',
      }}
    >
      <p className="text-xs font-medium mb-2" style={{ color: 'hsl(20 25% 45%)' }}>Agent Status</p>
      <div className="flex items-center gap-3">
        <div className={cn('w-2 h-2 rounded-full', generating ? 'bg-orange-400 animate-pulse' : 'bg-green-400')} />
        <div>
          <p className="text-xs font-medium" style={{ color: 'hsl(20 40% 10%)' }}>Content Creation Agent</p>
          <p className="text-xs" style={{ color: 'hsl(20 25% 45%)' }}>
            {generating ? 'Generating content...' : 'Ready'}
          </p>
        </div>
      </div>
    </div>
  )
}

export default function Page() {
  const [idea, setIdea] = useState('')
  const [pointers, setPointers] = useState('')
  const [platforms, setPlatforms] = useState<PlatformState>({ twitter: true, linkedin: true, discord: true })
  const [content, setContent] = useState<ContentState>({ twitter: '', linkedin: '', discord: '' })
  const [generating, setGenerating] = useState(false)
  const [regenerating, setRegenerating] = useState<PlatformState>({ twitter: false, linkedin: false, discord: false })
  const [copied, setCopied] = useState<PlatformState>({ twitter: false, linkedin: false, discord: false })
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [hasGenerated, setHasGenerated] = useState(false)
  const [showSample, setShowSample] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  const togglePlatform = useCallback((platform: PlatformKey) => {
    setPlatforms(prev => ({ ...prev, [platform]: !prev[platform] }))
  }, [])

  const handleGenerate = useCallback(async () => {
    if (!idea.trim()) return
    setError(null)
    setGenerating(true)
    setActiveAgentId(AGENT_ID)

    const activePlatforms: string[] = []
    if (platforms.twitter) activePlatforms.push('Twitter')
    if (platforms.linkedin) activePlatforms.push('LinkedIn')
    if (platforms.discord) activePlatforms.push('Discord')

    if (activePlatforms.length === 0) {
      setError('Please select at least one platform.')
      setGenerating(false)
      setActiveAgentId(null)
      return
    }

    const pointersFormatted = pointers
      .split('\n')
      .filter(p => p.trim())
      .map(p => `- ${p.trim()}`)
      .join('\n')

    const message = `Generate platform-specific content for the following idea and key messages.

High-level idea: ${idea.trim()}

${pointersFormatted ? `Key messages/pointers:\n${pointersFormatted}` : ''}

Generate content for these platforms: ${activePlatforms.join(', ')}

For platforms not requested, return an empty string.`

    try {
      const result = await callAIAgent(message, AGENT_ID)

      if (result.success) {
        const parsed = parseAgentResponse(result)
        setContent(prev => ({
          twitter: platforms.twitter ? (parsed.twitter || prev.twitter) : prev.twitter,
          linkedin: platforms.linkedin ? (parsed.linkedin || prev.linkedin) : prev.linkedin,
          discord: platforms.discord ? (parsed.discord || prev.discord) : prev.discord,
        }))
        setHasGenerated(true)
      } else {
        setError(result?.error ?? 'Failed to generate content. Please try again.')
      }
    } catch (err) {
      setError('Network error. Please check your connection and try again.')
    } finally {
      setGenerating(false)
      setActiveAgentId(null)
    }
  }, [idea, pointers, platforms])

  const handleRegenerate = useCallback(async (platform: PlatformKey) => {
    if (!idea.trim()) return
    setError(null)
    setRegenerating(prev => ({ ...prev, [platform]: true }))
    setActiveAgentId(AGENT_ID)

    const platformName = PLATFORM_CONFIG[platform].name
    const pointersFormatted = pointers
      .split('\n')
      .filter(p => p.trim())
      .map(p => `- ${p.trim()}`)
      .join('\n')

    const message = `Regenerate only the ${platformName} content for this idea: ${idea.trim()}

${pointersFormatted ? `Key messages/pointers:\n${pointersFormatted}` : ''}

Only return the ${platformName} content. Make it different and creative compared to the previous version.`

    try {
      const result = await callAIAgent(message, AGENT_ID)

      if (result.success) {
        const parsed = parseAgentResponse(result)
        const newContent = parsed?.[platform] ?? ''
        if (newContent) {
          setContent(prev => ({ ...prev, [platform]: newContent }))
        }
      } else {
        setError(`Failed to regenerate ${platformName} content.`)
      }
    } catch (err) {
      setError(`Network error while regenerating ${platformName} content.`)
    } finally {
      setRegenerating(prev => ({ ...prev, [platform]: false }))
      setActiveAgentId(null)
    }
  }, [idea, pointers])

  const handleCopy = useCallback(async (platform: PlatformKey) => {
    const displayContent = showSample && !hasGenerated ? SAMPLE_CONTENT[platform] : content[platform]
    if (!displayContent) return
    try {
      await navigator.clipboard.writeText(displayContent)
      setCopied(prev => ({ ...prev, [platform]: true }))
      setTimeout(() => setCopied(prev => ({ ...prev, [platform]: false })), 2000)
    } catch {
      // Fallback: create a textarea and copy
      const ta = document.createElement('textarea')
      ta.value = displayContent
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
      setCopied(prev => ({ ...prev, [platform]: true }))
      setTimeout(() => setCopied(prev => ({ ...prev, [platform]: false })), 2000)
    }
  }, [content, showSample, hasGenerated])

  const handleContentChange = useCallback((platform: PlatformKey, value: string) => {
    setContent(prev => ({ ...prev, [platform]: value }))
  }, [])

  const anyRegenerating = regenerating.twitter || regenerating.linkedin || regenerating.discord
  const isAnyLoading = generating || anyRegenerating

  return (
    <ErrorBoundary>
      <div
        style={{
          ...THEME_VARS,
          background: 'linear-gradient(135deg, hsl(30 50% 97%) 0%, hsl(20 45% 95%) 35%, hsl(40 40% 96%) 70%, hsl(15 35% 97%) 100%)',
          minHeight: '100vh',
        } as React.CSSProperties}
        className="font-sans"
      >
        {/* Header */}
        <header
          className="sticky top-0 z-40"
          style={{
            backdropFilter: 'blur(16px)',
            background: 'rgba(255,255,255,0.7)',
            borderBottom: '1px solid hsl(30 35% 88%)',
          }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center"
                style={{ background: 'linear-gradient(135deg, hsl(24 95% 53%), hsl(12 80% 50%))' }}
              >
                <FiZap className="w-4 h-4 text-white" />
              </div>
              <h1 className="text-lg font-semibold" style={{ color: 'hsl(20 40% 10%)', letterSpacing: '-0.01em' }}>
                ContentCraft
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 text-sm" style={{ color: 'hsl(20 25% 45%)' }}>
                Sample Data
                <Switch
                  checked={showSample}
                  onCheckedChange={setShowSample}
                />
              </label>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col lg:flex-row gap-6">
            {/* Left Panel - Input */}
            <div className="w-full lg:w-[40%] space-y-5">
              <div
                className="p-5 space-y-5"
                style={{
                  backdropFilter: 'blur(16px)',
                  background: 'rgba(255,255,255,0.75)',
                  border: '1px solid rgba(255,255,255,0.18)',
                  borderRadius: '0.875rem',
                  boxShadow: '0 4px 16px rgba(0,0,0,0.06)',
                }}
              >
                {/* Idea Input */}
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: 'hsl(20 40% 10%)' }}>
                    Content Idea
                  </label>
                  <Textarea
                    value={showSample && !idea ? 'The power of simplifying your morning routine - why less is more for productivity' : idea}
                    onChange={(e) => setIdea(e.target.value)}
                    placeholder="What's your content about?"
                    rows={4}
                    className="resize-none text-sm"
                    style={{
                      borderRadius: '0.875rem',
                      borderColor: 'hsl(30 35% 88%)',
                      backgroundColor: 'rgba(255,255,255,0.6)',
                      color: 'hsl(20 40% 10%)',
                      lineHeight: '1.55',
                      letterSpacing: '-0.01em',
                    }}
                  />
                </div>

                {/* Pointers Input */}
                <div>
                  <label className="block text-sm font-medium mb-2" style={{ color: 'hsl(20 40% 10%)' }}>
                    Key Messages
                  </label>
                  <Textarea
                    value={showSample && !pointers ? 'Simplicity beats complexity\nConsistency over intensity\nRemove friction instead of adding habits\nStart with the hardest task first' : pointers}
                    onChange={(e) => setPointers(e.target.value)}
                    placeholder="Key messages, one per line"
                    rows={4}
                    className="resize-none text-sm"
                    style={{
                      borderRadius: '0.875rem',
                      borderColor: 'hsl(30 35% 88%)',
                      backgroundColor: 'rgba(255,255,255,0.6)',
                      color: 'hsl(20 40% 10%)',
                      lineHeight: '1.55',
                      letterSpacing: '-0.01em',
                    }}
                  />
                  <p className="text-xs mt-1.5" style={{ color: 'hsl(20 25% 45%)' }}>
                    One key message per line. These will become talking points.
                  </p>
                </div>

                {/* Platform Toggles */}
                <div>
                  <label className="block text-sm font-medium mb-3" style={{ color: 'hsl(20 40% 10%)' }}>
                    Platforms
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {(['twitter', 'linkedin', 'discord'] as PlatformKey[]).map((p) => (
                      <PlatformToggle
                        key={p}
                        platform={p}
                        active={platforms[p]}
                        onToggle={() => togglePlatform(p)}
                      />
                    ))}
                  </div>
                </div>

                {/* Error Display */}
                {error && (
                  <div
                    className="flex items-start gap-2 p-3 text-sm rounded-lg"
                    style={{
                      backgroundColor: 'hsl(0 84% 60% / 0.08)',
                      color: 'hsl(0 84% 40%)',
                      borderRadius: '0.75rem',
                    }}
                  >
                    <FiAlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                {/* Generate Button */}
                <Button
                  onClick={handleGenerate}
                  disabled={generating || (!idea.trim() && !showSample)}
                  className="w-full h-11 text-sm font-medium"
                  style={{
                    borderRadius: '0.875rem',
                    backgroundColor: generating ? 'hsl(24 95% 53% / 0.7)' : 'hsl(24 95% 53%)',
                    color: 'hsl(30 40% 98%)',
                  }}
                >
                  {generating ? (
                    <span className="flex items-center gap-2">
                      <FiLoader className="w-4 h-4 animate-spin" />
                      Generating...
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <FiZap className="w-4 h-4" />
                      Generate Content
                    </span>
                  )}
                </Button>

                {/* Manage Examples Button */}
                <Button
                  variant="ghost"
                  onClick={() => setDrawerOpen(true)}
                  className="w-full text-sm"
                  style={{
                    color: 'hsl(20 25% 45%)',
                    borderRadius: '0.875rem',
                  }}
                >
                  <FiEdit3 className="w-4 h-4 mr-2" />
                  Manage Writing Examples
                </Button>
              </div>

              {/* Agent Status */}
              <AgentStatusSection activeAgentId={activeAgentId} generating={isAnyLoading} />
            </div>

            {/* Right Panel - Output Cards */}
            <div className="w-full lg:w-[60%] space-y-4">
              {!hasGenerated && !showSample && (
                <div
                  className="flex items-center gap-2.5 p-4 mb-2"
                  style={{
                    backdropFilter: 'blur(16px)',
                    background: 'rgba(255,255,255,0.6)',
                    border: '1px solid rgba(255,255,255,0.18)',
                    borderRadius: '0.875rem',
                    color: 'hsl(20 25% 45%)',
                  }}
                >
                  <FiInfo className="w-4 h-4 flex-shrink-0" />
                  <p className="text-sm">
                    Enter your content idea, add key messages, and click Generate. Your content will be tailored for each platform.
                  </p>
                </div>
              )}

              {(['twitter', 'linkedin', 'discord'] as PlatformKey[]).map((platform) => (
                <PlatformCard
                  key={platform}
                  platform={platform}
                  content={content[platform]}
                  generating={generating && platforms[platform]}
                  regenerating={regenerating[platform]}
                  copied={copied[platform]}
                  hasGenerated={hasGenerated}
                  showSample={showSample}
                  onContentChange={(value) => handleContentChange(platform, value)}
                  onRegenerate={() => handleRegenerate(platform)}
                  onCopy={() => handleCopy(platform)}
                />
              ))}
            </div>
          </div>
        </main>

        {/* Writing Examples Drawer */}
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto" style={{ backgroundColor: 'hsl(30 40% 98%)' }}>
            <SheetHeader className="mb-4">
              <SheetTitle style={{ color: 'hsl(20 40% 10%)' }}>Writing Examples</SheetTitle>
              <SheetDescription style={{ color: 'hsl(20 25% 45%)' }}>
                Upload your sample tweets, LinkedIn posts, and Discord messages to help the AI match your writing style. Supported formats: PDF, DOCX, TXT.
              </SheetDescription>
            </SheetHeader>
            <KnowledgeBaseUpload ragId={RAG_ID} />
          </SheetContent>
        </Sheet>
      </div>
    </ErrorBoundary>
  )
}
