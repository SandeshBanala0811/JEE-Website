'use client'

import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from 'react'
import { signIn } from 'next-auth/react'
import { ArrowDown, ArrowRight, BookOpen, Bookmark, Crosshair, Eye, EyeOff, LockKeyhole, UserRound, X } from 'lucide-react'
import styles from './landing.module.css'

type Mode = 'login' | 'register'
const steps = [
  { title: 'Revise the concept.', text: 'Start with the electric field of a point charge. Switch between the short note and formula sheet.', icon: BookOpen },
  { title: 'Practise a question.', text: 'Use the formula to predict how the field changes with distance.', icon: Crosshair },
  { title: 'See what to revisit.', text: 'Find the mistake you saved and jump back to the formula for your next revision.', icon: Bookmark },
]
const choices = ['One-half', 'One-quarter', 'Twice as strong', 'Unchanged']

export function ApexLanding() {
  const site = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const request = useRef(0)
  const [mode, setMode] = useState<Mode>('login')
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [active, setActive] = useState(0)
  const [formula, setFormula] = useState(false)
  const [answer, setAnswer] = useState<number>()
  const [saved, setSaved] = useState(false)
  const scenes = useRef<(HTMLElement | null)[]>([])
  const panels = useRef<(HTMLElement | null)[]>([])
  const quiz = useRef<HTMLElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const load = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setReady(true)
        load.disconnect()
      }
    }, { rootMargin: '450px' })
    if (reduced.matches) setReady(true)
    if (quiz.current) load.observe(quiz.current)
    const reveal = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.setAttribute('data-visible', '')
        reveal.unobserve(entry.target)
      }
    }, { threshold: 0.18, rootMargin: '0px 0px -24px 0px' })
    for (const section of site.current?.querySelectorAll('[data-reveal]') ?? []) {
      reveal.observe(section)
    }
    const follow = new IntersectionObserver(entries => {
      if (matchMedia('(max-width: 760px)').matches) return
      for (const entry of entries) {
        if (entry.isIntersecting) setActive(Number((entry.target as HTMLElement).dataset.step))
      }
    }, { rootMargin: '-35% 0px -45% 0px' })
    for (const scene of scenes.current) {
      if (!scene) continue
      follow.observe(scene)
    }
    return () => { load.disconnect(); follow.disconnect(); reveal.disconnect() }
  }, [])

  useEffect(() => {
    const viewport = window.visualViewport
    const resize = () => {
      dialog.current?.style.setProperty('--visible-height', String(viewport?.height ?? window.innerHeight) + 'px')
      dialog.current?.style.setProperty('--visible-top', String(viewport?.offsetTop ?? 0) + 'px')
    }
    resize()
    viewport?.addEventListener('resize', resize)
    viewport?.addEventListener('scroll', resize)
    return () => {
      viewport?.removeEventListener('resize', resize)
      viewport?.removeEventListener('scroll', resize)
    }
  }, [])

  function selectMode(next: Mode) {
    setMode(next)
    setShowPassword(false)
    setError('')
  }

  function open(event: MouseEvent<HTMLButtonElement>, next: Mode) {
    opener.current = event.currentTarget
    selectMode(next)
    dialog.current?.showModal()
    document.documentElement.classList.add(styles.locked)
    requestAnimationFrame(() => dialog.current?.querySelector('input')?.focus({ preventScroll: true }))
  }

  function dismiss() {
    request.current += 1
    setPending(false)
    setError('')
    document.documentElement.classList.remove(styles.locked)
    opener.current?.focus({ preventScroll: true })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const fields = new FormData(event.currentTarget)
    const name = String(fields.get('name') ?? '').trim()
    const username = String(fields.get('username') ?? '').trim()
    const password = String(fields.get('password') ?? '')
    const register = mode === 'register'
    if (!username || !password || (register && !name)) {
      setError('Complete all fields to continue.')
      return
    }
    if (register && !/^[a-z0-9][a-z0-9._-]{2,23}$/i.test(username)) {
      setError('Use 3–24 characters for your username. Start with a letter or number, then use letters, numbers, dots, underscores or hyphens.')
      return
    }
    if (register && password.length < 8) {
      setError('Use at least 8 characters for your password.')
      return
    }
    const id = ++request.current
    let created = false
    setPending(true)
    setError('')
    try {
      if (register) {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name, username, password }),
        })
        if (id !== request.current) return
        if (!response.ok) {
          const data = await response.json().catch(() => null)
          if (id === request.current) setError(data?.error || 'Could not create your account. Try again.')
          return
        }
        created = true
      }
      const result = await signIn('credentials', { username, password, redirect: false, callbackUrl: '/dashboard' })
      if (id !== request.current) return
      if (result?.ok && !result.error) {
        window.location.assign('/dashboard')
        return
      }
      if (created) selectMode('login')
      setError(created ? 'Account created. Log in with your new username and password.' : result?.error === 'CredentialsSignin'
        ? 'Check your username and password and try again.' : 'Could not log in. Try again.')
    } catch {
      if (id !== request.current) return
      if (created) selectMode('login')
      setError(created ? 'Account created. Log in with your new username and password.' : 'Could not reach ApexJEE. Check your connection and try again.')
    } finally {
      if (id === request.current) setPending(false)
    }
  }

  function go(index: number, focus = false) {
    setActive(index)
    const mobile = matchMedia('(max-width: 760px)').matches
    const target = mobile || !focus ? scenes.current[index] : panels.current[index]
    if (mobile || !focus) target?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
    if (focus) requestAnimationFrame(() => {
      document.querySelector<HTMLElement>(mobile ? '#formula-mobile' : '#formula-desktop')?.focus({ preventScroll: true })
    })
  }

  function revisit() {
    setFormula(true)
    go(0, true)
  }

  function actions(header = false) {
    const login = <button type="button" className={styles.textButton} onClick={event => open(event, 'login')}>Log in</button>
    const register = <button type="button" className={styles.primary} onClick={event => open(event, 'register')}>Create account</button>
    return <div className={styles.actions}>{header ? <>{login}{register}</> : <>{register}{login}</>}</div>
  }

  function panel(index: number, layout: 'mobile' | 'desktop') {
    return (
      <div className={styles.product}>
        <div className={styles.productBar}><span>Sample study session</span><span>Physics / Electrostatics</span></div>
        <div className={styles.productBody}>
          {index === 0 && <>
            <div className={styles.switcher} aria-label="Revision material">
              <button type="button" aria-pressed={!formula} onClick={() => setFormula(false)}>Short note</button>
              <button type="button" aria-pressed={formula} onClick={() => setFormula(true)}>Formula sheet</button>
            </div>
            <h3>Electric field of a point charge</h3>
            <p>{formula ? 'E is the field magnitude, k is Coulomb’s constant, |q| is the charge magnitude, and r is the distance from the charge.' : 'Electric field is force per unit positive test charge. It points away from a positive source charge and toward a negative one.'}</p>
            <div className={styles.equation} id={'formula-' + layout} tabIndex={-1}>E = k|q| / r<sup>2</sup></div>
            <button type="button" className={styles.secondary} onClick={() => go(1)}>Practise a question</button>
          </>}
          {index === 1 && <>
            <h3>What happens to the electric field if you double your distance from the charge?</h3>
            <div className={styles.choices}>{choices.map((choice, i) => <button type="button" key={choice} aria-pressed={answer === i} onClick={() => setAnswer(i)}>{choice}</button>)}</div>
            <div aria-live="polite">{answer !== undefined && <p><strong>{answer === 1 ? 'Correct.' : 'The field drops to one-quarter.'}</strong> Doubling r multiplies r² by 4, so the field becomes E/4.</p>}</div>
            {answer !== undefined && answer !== 1 && !saved && <button type="button" className={styles.secondary} onClick={() => { setSaved(true); go(2) }}>Save to sample Mistake Book</button>}
            {(saved || answer === 1) && <button type="button" className={styles.secondary} onClick={() => go(2)}>See what to revisit</button>}
          </>}
          {index === 2 && <>
            <h3>Sample Mistake Book</h3>
            <p>{saved ? 'Saved · Electric field when distance doubles' : 'An incorrect answer can be saved here from the practice step.'}</p>
            <div className={styles.suggestion}>
              <p>Sample dashboard suggestion</p>
              <h3>Revisit electric field</h3>
              <button type="button" className={styles.secondary} onClick={revisit}>Open the exact formula</button>
            </div>
          </>}
        </div>
      </div>
    )
  }

  return (
    <div className={styles.site} ref={site}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <a className={styles.brand} href="#top">Apex<span>JEE</span></a>
          {actions(true)}
        </div>
      </header>
      <main id="top">
        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.kicker}>The study workspace for JEE Main & Advanced</p>
            <div className={styles.heroBrand}><span className={styles.heroWord}>Apex</span><span className={styles.heroWord}>JEE</span></div>
            <div className={styles.trace} aria-hidden="true" />
            <h1>Know what to study next.</h1>
            <p>Revise a concept, practise it, and see where you need more work.</p>
            {actions()}
          </div>
          <a className={styles.heroPreview} href="#study-session">
            <div className={styles.productBar}><span>Sample study session</span><span>Physics</span></div>
            <div className={styles.field} aria-hidden="true">
              <div className={styles.rings}><i/><i/><i/><i/><i/><b>+</b></div>
              <div className={styles.fieldLabel}>E ∝ 1/r²</div>
            </div>
            <div className={styles.previewFooter}><div><span>Chapter</span><strong>Electrostatics</strong></div><ArrowDown size={20} aria-hidden="true" /></div>
          </a>
        </section>

        <section className={styles.problem}>
          <h2 data-reveal="left">You finished a mock.<br />What should you study next?</h2>
          <div data-reveal="right">
            <p>When your scores, mistakes, and revision materials sit in different places, it’s easy to finish a mock without a clear plan for what comes next. ApexJEE brings short notes, formula sheets, question practice, and the Mistake Book into one workspace. The difference is what happens after you get something wrong. You can save the mistake, find the concept behind it, and know what to revise in your next session.</p>
            <p className={styles.example}>Missed an electric field question <span>→</span> Save the mistake <span>→</span> Revisit the formula</p>
          </div>
        </section>

        <section className={styles.study} id="study-session" ref={quiz}>
          <div data-reveal="left">
            <p className={styles.kicker}>Sample study session / Electrostatics</p>
            <h2>One chapter, three steps.</h2>
          </div>
          <div className={styles.studyGrid}>
            <div className={styles.scenes} data-active={active}>
              {steps.map(({ title, text, icon: Icon }, index) => (
                <article className={styles.scene} key={title} data-step={index} ref={node => { scenes.current[index] = node }}>
                  <div className={styles.stepCopy} data-reveal={index % 2 === 0 ? 'left' : 'right'}>
                    <button className={styles.stepButton} type="button" aria-pressed={active === index} onClick={() => setActive(index)}><Icon size={20} aria-hidden="true" />{title}</button>
                    <p>{text}</p>
                  </div>
                  <div className={styles.mobilePanel} data-reveal={index % 2 === 0 ? 'right' : 'left'}>{(index === 0 || ready) && panel(index, 'mobile')}</div>
                </article>
              ))}
            </div>
            <div className={styles.desktopPanel}>
              <div data-reveal="right">
                {steps.map((step, index) => <section key={step.title} className={styles.swap} hidden={active !== index} ref={node => { panels.current[index] = node }}>{(index === 0 || ready) && panel(index, 'desktop')}</section>)}
              </div>
            </div>
          </div>
        </section>

        <section className={styles.final}>
          <div data-reveal="up">
            <h2>Start with one chapter.</h2>
            <p>Create an account to save your practice, mistakes, and revision progress.</p>
            {actions()}
          </div>
        </section>
      </main>
      <footer className={styles.footer}><span className={styles.brand}>Apex<span>JEE</span></span><span>Made by Sandesh</span></footer>

      <dialog ref={dialog} className={styles.dialog} aria-labelledby="account-title" onClose={dismiss} onClick={event => {
        if (event.target === event.currentTarget) dialog.current?.close()
      }}>
        <div className={styles.dialogBody}>
          <button type="button" className={styles.close} aria-label="Close account dialog" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button>
          <div className={styles.accountArt}>
            <div aria-hidden="true" className={styles.accountDiagram}>
              <div className={styles.rings}><i/><i/><i/><i/><i/><b>+</b></div>
            </div>
            <span className={styles.brand}>Apex<span>JEE</span></span>
            <p>JEE Main<br />&amp; Advanced</p>
          </div>
          <div className={styles.accountContent}>
            <p className={styles.accountBrand}>Apex<span>JEE</span></p>
            <h2 id="account-title">{mode === 'register' ? 'Create account' : 'Log in'}</h2>
            <div className={styles.accountModes} data-mode={mode} aria-label="Account form">
              <button type="button" disabled={pending} aria-pressed={mode === 'login'} onClick={() => { if (mode !== 'login') selectMode('login') }}>Log in</button>
              <button type="button" disabled={pending} aria-pressed={mode === 'register'} onClick={() => { if (mode !== 'register') selectMode('register') }}>Create account</button>
            </div>
            <form key={mode} onSubmit={submit} aria-busy={pending}>
              {mode === 'register' && <label>Name<span className={styles.accountField}><UserRound size={16} aria-hidden="true" /><input name="name" autoComplete="name" required maxLength={60} readOnly={pending} /></span></label>}
              <label>Username<span className={styles.accountField}><UserRound size={16} aria-hidden="true" /><input name="username" autoComplete="username" autoCapitalize="none" spellCheck={false} required readOnly={pending} /></span></label>
              <label htmlFor="account-password">Password</label>
              <div className={styles.accountField}>
                <LockKeyhole size={16} aria-hidden="true" />
                <input id="account-password" type={showPassword ? 'text' : 'password'} name="password" autoComplete={mode === 'register' ? 'new-password' : 'current-password'} aria-describedby={mode === 'register' ? 'password-hint' : undefined} required readOnly={pending} />
                <button type="button" className={styles.passwordToggle} aria-label={showPassword ? 'Hide password' : 'Show password'} onClick={() => setShowPassword(value => !value)}>
                  {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                </button>
              </div>
              {mode === 'register' && <p className={styles.hint} id="password-hint">Use at least 8 characters for your password.</p>}
              <div className={styles.accountError} role="alert">{error && <p className={styles.error}>{error}</p>}</div>
              <button className={styles.primary + ' ' + styles.accountSubmit} type="submit" disabled={pending}>
                {pending ? (mode === 'register' ? 'Creating account…' : 'Logging in…') : (mode === 'register' ? 'Create account' : 'Log in')}
                {!pending && <ArrowRight size={17} aria-hidden="true" />}
              </button>
            </form>
          </div>
        </div>
      </dialog>
    </div>
  )
}
