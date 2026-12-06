import { useState } from 'react'

export default function PasswordGate({ children }) {
  const sessionKey = 'infopackgen-access-granted'
  const configuredPassword = import.meta.env.VITE_ACCESS_PASSWORD
  const [password, setPassword] = useState('')
  const [error, setError] = useState(false)
  const [unlocked, setUnlocked] = useState(() => sessionStorage.getItem(sessionKey) === 'true')

  const submit = (event) => {
    event.preventDefault()
    if (password === configuredPassword) {
      sessionStorage.setItem(sessionKey, 'true')
      setError(false)
      setUnlocked(true)
      return
    }
    setError(true)
  }

  if (unlocked) return children

  return (
    <main className="password-page">
      <form className="password-card" onSubmit={submit}>
        <span className="password-kicker">PROTECTED ACCESS</span>
        <h1>Info Pack Builder</h1>
        <p>Enter the password to continue.</p>
        <label>
          <span>Password</span>
          <input
            type="password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value)
              setError(false)
            }}
            autoComplete="current-password"
            autoFocus
          />
        </label>
        {error && <div className="password-error" role="alert">Incorrect password.</div>}
        <button type="submit">Continue</button>
      </form>
    </main>
  )
}
