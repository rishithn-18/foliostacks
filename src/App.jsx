import { useEffect, useState } from 'react'
import { supabase } from './lib/supabaseClient'
import Dashboard from './pages/Dashboard'
import './App.css'

function App() {
  const [session, setSession] = useState(null)
  const [isLogin, setIsLogin] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setSession(session)
      }
    )

    return () => listener.subscription.unsubscribe()
  }, [])

  async function handleAuth(e) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    const { error } = isLogin
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password })

    if (error) {
      setMessage(error.message)
    } else if (!isLogin) {
      setMessage('Account created! Check your email if confirmation is required.')
    }

    setLoading(false)
  }

  if (loading) return <p>Loading FolioStack...</p>

  if (session) return <Dashboard />

  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>FolioStack<span>.</span></h1>
        <p className="subtitle">Your notes. Safe in one place.</p>

        <h2>{isLogin ? 'Welcome back' : 'Create your account'}</h2>

        <form onSubmit={handleAuth}>
          <label>Email</label>
          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />

          <label>Password</label>
          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            minLength={6}
            required
          />

          <button type="submit" disabled={loading}>
            {loading ? 'Please wait...' : isLogin ? 'Log in' : 'Sign up'}
          </button>
        </form>

        {message && <p className="message">{message}</p>}

        <p className="switch">
          {isLogin ? "Don't have an account?" : 'Already have an account?'}
          <button
            type="button"
            onClick={() => {
              setIsLogin(!isLogin)
              setMessage('')
            }}
          >
            {isLogin ? 'Sign up' : 'Log in'}
          </button>
        </p>
      </section>
    </main>
  )
}

export default App