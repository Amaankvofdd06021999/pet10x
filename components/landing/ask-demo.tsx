"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { SiteIcon } from "@/components/site/site-icon"
import { SiteImage } from "@/components/site/site-image"

type Sample = { question: string; answer: ReactNode; source: string; note: string }

const SAMPLES: Sample[] = [
  {
    question: "When was Milo’s last vaccination?",
    answer: (
      <>
        Milo’s vaccination record shows <mark>12 May</mark>.
      </>
    ),
    source: "Vaccination record",
    note: "Milo · Vaccination given 12 May at Cedar Grove Animal Clinic.",
  },
  {
    question: "Which vet did Milo see?",
    answer: (
      <>
        Milo saw <mark>Dr. Chen</mark> at Cedar Grove Animal Clinic on 12 May.
      </>
    ),
    source: "Visit summary",
    note: "Attending vet · Dr. Chen. Patient · Milo. Cedar Grove Animal Clinic, 12 May.",
  },
  {
    question: "What should I bring next time?",
    answer: (
      <>
        Bring Milo’s <mark>vaccination booklet</mark> and a list of his current foods.
      </>
    ),
    source: "Visit notes",
    note: "For the next visit, please bring Milo’s vaccination booklet and a current food list.",
  },
]

type Phase = "typing" | "thinking" | "answered"

/**
 * The Pet10x AI sample on the landing page: pick a question and it types
 * itself into the prompt box, the assistant thinks for a beat, then the answer
 * and its source arrive. The server HTML is the finished first answer, so the
 * section reads fine before (or without) scripts; the first question plays
 * once when the box scrolls into view.
 */
export function AskDemo() {
  const [active, setActive] = useState(0)
  const [typed, setTyped] = useState(SAMPLES[0].question.length)
  const [phase, setPhase] = useState<Phase>("answered")
  const box = useRef<HTMLDivElement>(null)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])

  const clear = () => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }

  const ask = (index: number) => {
    clear()
    setActive(index)
    const text = SAMPLES[index].question
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setTyped(text.length)
      setPhase("answered")
      return
    }
    setTyped(0)
    setPhase("typing")
    const step = 26
    for (let i = 1; i <= text.length; i++) timers.current.push(setTimeout(() => setTyped(i), i * step))
    const done = text.length * step
    timers.current.push(setTimeout(() => setPhase("thinking"), done + 180))
    timers.current.push(setTimeout(() => setPhase("answered"), done + 900))
  }

  useEffect(() => {
    const el = box.current
    if (!el) return
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        watcher.disconnect()
        ask(0)
      },
      { threshold: 0.5 },
    )
    watcher.observe(el)
    return () => {
      watcher.disconnect()
      clear()
    }
    // ask is stable in behaviour; running once on mount is the intent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const sample = SAMPLES[active]
  const shown = sample.question.slice(0, typed)

  return (
    <div className="ask-demo" ref={box} data-phase={phase}>
      <div className="ask-prompt">
        <p className="ask-question" aria-label={sample.question}>
          <span aria-hidden>{shown}</span>
          {phase === "typing" && <i className="ask-caret" aria-hidden />}
        </p>
        <div className="ask-prompt-foot">
          <span className="ask-profile">
            <SiteImage src="/site/milo.webp" alt="" />
            Milo’s profile <small>Example</small>
          </span>
          <span className="ask-send" aria-hidden>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2">
              <path d="M12 19V5m-6 6 6-6 6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>
      </div>
      <div className="ask-chips" role="group" aria-label="Sample questions">
        {SAMPLES.map((s, i) => (
          <button key={s.question} type="button" aria-pressed={i === active} onClick={() => ask(i)}>
            {s.question}
          </button>
        ))}
      </div>
      <div className="ask-answer" aria-live="polite">
        <span className="ask-label">
          <SiteIcon name="spark" />
          Pet10x AI
        </span>
        {phase === "answered" ? (
          <div className="ask-reply" key={active}>
            <p>{sample.answer}</p>
            <details>
              <summary>
                <SiteIcon name="file" />
                {sample.source}
                <SiteIcon name="down" />
              </summary>
              <p>{sample.note}</p>
            </details>
          </div>
        ) : (
          <div className="ask-thinking" aria-label="Pet10x AI is checking Milo’s records">
            <i />
            <i />
            <i />
          </div>
        )}
      </div>
    </div>
  )
}
