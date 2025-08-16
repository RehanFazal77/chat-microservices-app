
import React, { useEffect, useRef, useState } from 'react'
import io from 'socket.io-client'

const API = {
  signup: (body) => fetch('/api/auth/signup', { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body)}).then(r=>r.json()),
  login:  (body) => fetch('/api/auth/login',  { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body)}).then(r=>r.json()),
  me:     (tok) => fetch('/api/users/me', { headers: { Authorization: `Bearer ${tok}` } }).then(r=>r.json()),
  history: (tok, room) => fetch(`/api/messages/${encodeURIComponent(room)}`, { headers: { Authorization: `Bearer ${tok}` } }).then(r=>r.json()),
}

export default function App() {
  const [token, setToken] = useState(localStorage.getItem('token') || null)
  const [user, setUser] = useState(null)
  const [room, setRoom] = useState('general')
  const [rooms] = useState(['general','random','help'])
  const [messages, setMessages] = useState([])
  const [text, setText] = useState('')
  const socketRef = useRef(null)

  useEffect(() => {
    if (!token) return
    API.me(token).then(r => {
      if (r?.user) setUser(r.user)
      else { setToken(null); localStorage.removeItem('token') }
    })
  }, [token])

  useEffect(() => {
    if (!token) return
    const s = io('/', { path: '/socket.io', auth: { token } })
    s.on('chat:new', (msg) => setMessages(m => [...m, msg]))
    s.on('connect_error', (e) => console.error('socket error', e.message))
    socketRef.current = s
    return () => s.disconnect()
  }, [token])

  const join = async r => {
    console.log("Joining room:", r);
    if (!socketRef.current || !token) return
    setRoom(r)
    socketRef.current.emit('join', r)
    const h = await API.history(token, r)
    setMessages(h.messages?.map(m => ({ roomId: r, from: { id: m.from }, content: m.content, ts: m.ts })) || [])
  }

  const send = () => {
    if (!text) return
    socketRef.current.emit('chat:send', { roomId: room, content: text }, (ack) => {
      if (!ack?.ok) console.error('send failed', ack?.error)
    })
    setText('')
  }

  const logout = () => { localStorage.removeItem('token'); setToken(null); setUser(null) }

  if (!token) return <Auth onAuth={(t,u)=>{ setToken(t); localStorage.setItem('token', t); setUser(u) }} />

  return (
    <div className="p-4">
      <div className="card space-y-4">
        <header className="flex items-center justify-between gap-2">
          <h2 className="text-xl font-semibold">Microservice Chat</h2>
          <div className="text-sm">
            <span className="mr-2">Hi, <b>{user?.name}</b></span>
            <button className="btn" onClick={logout}>Logout</button>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <aside className="md:col-span-1 space-y-2">
            <h3 className="font-semibold">Rooms</h3>
            <ul className="space-y-2">
              {['general','random','help'].map(r => (
                <li key={r}>
                  <button
                    onClick={() => join(r)}
                    className={`w-full text-left btn ${r===room ? 'bg-gray-200' : ''}`}
                  >#{r}</button>
                </li>
              ))}
            </ul>
            <div className="badge">Click a room to join & load history</div>
          </aside>

          <main className="md:col-span-3 flex flex-col h-[70vh]">
            <div className="flex-1 overflow-y-auto border rounded-xl p-3 bg-gray-50">
              {messages.map((m,i) => (
                <div key={i} className="py-1">
                  <span className={`${m.from?.id === user?._id ? 'text-emerald-700' : 'text-blue-700'} font-medium`}>
                    {m.from?.id === user?._id ? 'me' : m.from?.id?.slice(-6) || 'user'}
                  </span>
                  <span className="ml-2">{m.content}</span>
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-2">
              <input className="input" value={text} onChange={e=>setText(e.target.value)} placeholder={`Message #${room}`} />
              <button className="btn btn-primary" onClick={send}>Send</button>
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}

function Auth({ onAuth }) {
  const [name,setName] = useState('')
  const [email,setEmail] = useState('')
  const [password,setPassword] = useState('')

  const signup = async () => {
    const res = await API.signup({ name, email, password })
    if (res.token) onAuth(res.token, res.user); else alert(res.error || 'Signup failed')
  }
  const login = async () => {
    const res = await API.login({ email, password })
    if (res.token) onAuth(res.token, res.user); else alert(res.error || 'Login failed')
  }

  return (
    <div className="p-4">
      <div className="card space-y-3">
        <h2 className="text-xl font-semibold">Welcome</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <input className="input" placeholder="Name (for signup)" value={name} onChange={e=>setName(e.target.value)} />
          <input className="input" placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
          <input className="input" type="password" placeholder="Password" value={password} onChange={e=>setPassword(e.target.value)} />
        </div>
        <div className="flex gap-2">
          <button className="btn btn-primary" onClick={signup}>Sign Up</button>
          <button className="btn" onClick={login}>Log In</button>
        </div>
        <div className="badge">Sign up or login to continue</div>
      </div>
    </div>
  )
}
