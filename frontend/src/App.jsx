
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  ChevronDown,
  Clock3,
  LayoutDashboard,
  LogOut,
  Plus,
  Search,
  Settings,
  ShieldCheck,
  TriangleAlert,
  XCircle,
  Zap,
  Server,
  Globe,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import api from './api'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

const responseData = [
  { time: '09:00', response: 142 },
  { time: '10:00', response: 158 },
  { time: '11:00', response: 135 },
  { time: '12:00', response: 180 },
  { time: '13:00', response: 165 },
  { time: '14:00', response: 210 },
  { time: '15:00', response: 172 },
  { time: '16:00', response: 148 },
  { time: '17:00', response: 160 },
  { time: '18:00', response: 132 },
  { time: '19:00', response: 155 },
]

const endpoints = [
  {
    name: 'Production API',
    url: 'api.example.com/v1',
    status: 'Operational',
    uptime: '99.99%',
    response: '142 ms',
  },
  {
    name: 'Authentication Service',
    url: 'auth.example.com',
    status: 'Operational',
    uptime: '99.95%',
    response: '186 ms',
  },
  {
    name: 'Payment Gateway',
    url: 'payments.example.com',
    status: 'Degraded',
    uptime: '98.42%',
    response: '824 ms',
  },
  {
    name: 'User Service',
    url: 'users.example.com',
    status: 'Operational',
    uptime: '99.98%',
    response: '119 ms',
  },
]

const incidents = [
  {
    title: 'Elevated response time',
    service: 'Payment Gateway',
    time: 'Today, 2:42 PM',
    status: 'Investigating',
  },
  {
    title: 'Connection timeout',
    service: 'Authentication Service',
    time: 'Yesterday, 11:20 AM',
    status: 'Resolved',
  },
]

const navigation = [
  { name: 'Overview', icon: LayoutDashboard },
  { name: 'Endpoints', icon: Globe },
  { name: 'Incidents', icon: TriangleAlert },
  { name: 'Analytics', icon: Activity },
]

function MetricCard({ title, value, change, icon: Icon, positive }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-400">{title}</p>
        <Icon size={19} className="text-slate-500" />
      </div>

      <div className="mt-4 flex items-end justify-between gap-2">
        <h2 className="text-2xl font-semibold tracking-tight text-white">
          {value}
        </h2>

        <span className={`flex items-center gap-1 text-xs ${
          positive ? 'text-emerald-400' : 'text-rose-400'
        }`}>
          {positive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
          {change}
        </span>
      </div>
    </div>
  )
}

function StatusBadge({ status }) {
  const operational = status === 'Operational'
  const resolved = status === 'Resolved'

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${
      operational || resolved
        ? 'bg-emerald-400/10 text-emerald-400'
        : 'bg-amber-400/10 text-amber-400'
    }`}>
      {operational || resolved
        ? <CheckCircle2 size={13} />
        : <TriangleAlert size={13} />}
      {status}
    </span>
  )
}

function App() {
  const [backendStatus, setBackendStatus] = useState('Checking...')
  const [user, setUser] = useState(null)
  const [authChecking, setAuthChecking] = useState(true)
  const [authMode, setAuthMode] = useState('login')
  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    password: '',
  })
  const [authError, setAuthError] = useState('')
  const [authLoading, setAuthLoading] = useState(false)

  useEffect(() => {
    let isMounted = true

    const checkBackend = async () => {
      try {
        const response = await api.get('/health')

        if (isMounted) {
          setBackendStatus(
            response.data.database === 'Connected'
              ? 'Connected'
              : 'Database disconnected'
          )
        }
      } catch {
        if (isMounted) {
          setBackendStatus('Disconnected')
        }
      }
    }

    checkBackend()

    return () => {
      isMounted = false
    }
  }, [])

  // Restore the authenticated session when the app opens.
  useEffect(() => {
    let isMounted = true

    const restoreSession = async () => {
      try {
        const response = await api.get('/auth/me')
        if (isMounted) setUser(response.data.user)
      } catch {
        if (isMounted) setUser(null)
      } finally {
        if (isMounted) setAuthChecking(false)
      }
    }

    restoreSession()

    return () => {
      isMounted = false
    }
  }, [])

  const handleAuthSubmit = async (event) => {
    event.preventDefault()
    setAuthError('')
    setAuthLoading(true)

    try {
      const endpoint = authMode === 'login'
        ? '/auth/login'
        : '/auth/register'

      const payload = authMode === 'login'
        ? {
            email: authForm.email,
            password: authForm.password,
          }
        : authForm

      const response = await api.post(endpoint, payload)

      setUser(response.data.user)
      setAuthForm((current) => ({
        ...current,
        password: '',
      }))
    } catch (error) {
      setAuthError(
        error.response?.data?.message ||
        'Something went wrong. Please try again.'
      )
    } finally {
      setAuthLoading(false)
    }
  }

  const handleLogout = async () => {
    try {
      await api.post('/auth/logout')
      setUser(null)
      setAuthForm({
        name: '',
        email: '',
        password: '',
      })
      setAuthMode('login')
      setAuthError('')
    } catch {
      setAuthError('Unable to log out. Please check your connection.')
    }
  }

  const backendConnected = backendStatus === 'Connected'
  const backendChecking = backendStatus === 'Checking...'

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080d18] text-slate-300">
        <div className="text-center">
          <Activity size={34} className="mx-auto animate-pulse text-blue-400" />
          <p className="mt-4 text-sm">Restoring your APIWatch session...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#080d18] px-4 py-10 text-slate-200">
        <div className="w-full max-w-md">
          <div className="mb-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500">
              <Activity size={30} className="text-white" />
            </div>
            <h1 className="mt-4 text-2xl font-bold text-white">APIWatch</h1>
            <p className="mt-2 text-sm text-slate-400">
              Monitor your APIs. Understand your reliability.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-7 shadow-xl">
            <h2 className="text-xl font-semibold text-white">
              {authMode === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              {authMode === 'login'
                ? 'Sign in to continue to your monitoring workspace.'
                : 'Get started with your API monitoring workspace.'}
            </p>

            <form onSubmit={handleAuthSubmit} className="mt-6 space-y-4">
              {authMode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="mb-2 block text-sm text-slate-300">
                    Full name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={80}
                    value={authForm.name}
                    onChange={(event) => setAuthForm({
                      ...authForm,
                      name: event.target.value,
                    })}
                    placeholder="Your name"
                    className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-2 block text-sm text-slate-300">
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={authForm.email}
                  onChange={(event) => setAuthForm({
                    ...authForm,
                    email: event.target.value,
                  })}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="mb-2 block text-sm text-slate-300">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete={authMode === 'login' ? 'current-password' : 'new-password'}
                  required
                  minLength={authMode === 'register' ? 8 : undefined}
                  maxLength={72}
                  value={authForm.password}
                  onChange={(event) => setAuthForm({
                    ...authForm,
                    password: event.target.value,
                  })}
                  placeholder={authMode === 'register' ? 'At least 8 characters' : 'Enter your password'}
                  className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-blue-500"
                />
              </div>

              {authError && (
                <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-300">
                  {authError}
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="w-full rounded-lg bg-blue-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {authLoading
                  ? 'Please wait...'
                  : authMode === 'login'
                    ? 'Sign in'
                    : 'Create account'}
              </button>
            </form>

            <div className="mt-6 border-t border-slate-800 pt-5 text-center text-sm text-slate-400">
              {authMode === 'login'
                ? "Don't have an account?"
                : 'Already have an account?'}
              <button
                type="button"
                onClick={() => {
                  setAuthMode(authMode === 'login' ? 'register' : 'login')
                  setAuthError('')
                }}
                className="ml-2 font-medium text-blue-400 hover:text-blue-300"
              >
                {authMode === 'login' ? 'Create account' : 'Sign in'}
              </button>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-slate-600">
            APIWatch · API Monitoring & Reliability Platform
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#080d18] text-slate-200">

      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-slate-800 bg-[#0b1220] lg:flex">

        <div className="flex h-20 items-center gap-3 border-b border-slate-800 px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-500">
            <Activity size={21} className="text-white" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">APIWatch</h1>
            <p className="text-xs text-slate-500">Monitor with confidence</p>
          </div>
        </div>

        <div className="px-4 py-7">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Workspace
          </p>

          <nav className="space-y-1">
            {navigation.map((item, index) => {
              const Icon = item.icon

              return (
                <button
                  key={item.name}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
                    index === 0
                      ? 'bg-blue-500/10 font-medium text-blue-400'
                      : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  <Icon size={18} />
                  {item.name}
                </button>
              )
            })}
          </nav>

          <p className="mb-3 mt-9 px-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Preferences
          </p>

          <button className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm text-slate-400 hover:bg-slate-800 hover:text-white">
            <Settings size={18} />
            Settings
          </button>
        </div>

        <div className="mt-auto border-t border-slate-800 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 font-semibold text-indigo-300">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-white">{user.name}</p>
              <p className="truncate text-xs text-slate-500">{user.email}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="mt-4 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="min-w-0 lg:ml-64">

        <header className="flex h-20 items-center justify-between border-b border-slate-800 px-5 sm:px-8">
          <div>
            <p className="text-xs text-slate-500">Workspace / Dashboard</p>
            <h2 className="mt-1 text-lg font-semibold text-white">Overview</h2>
          </div>

          <div className="flex items-center gap-3">

            <div className="hidden items-center gap-2 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 sm:flex">
              <span
                className={`h-2 w-2 rounded-full ${
                  backendConnected
                    ? 'bg-emerald-400'
                    : backendChecking
                      ? 'bg-amber-400'
                      : 'bg-rose-400'
                }`}
              />
              Backend: {backendStatus}
            </div>

            <button className="hidden rounded-lg border border-slate-700 p-2 text-slate-400 hover:bg-slate-800 sm:block">
              <Search size={18} />
            </button>

            <button className="relative rounded-lg border border-slate-700 p-2 text-slate-400 hover:bg-slate-800">
              <Bell size={18} />
              <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-blue-500" />
            </button>

            <button className="flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-500">
              <Plus size={16} />
              <span className="hidden sm:inline">Add endpoint</span>
            </button>
          </div>
        </header>

        <div className="space-y-7 p-5 sm:p-8">

          <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="text-2xl font-semibold text-white">
                Good to see you, {user.name.split(' ')[0]}!
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Here's what's happening with your APIs today.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Sample dashboard data
              <span className="text-slate-600">•</span>
              Last 24 hours
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              title="Overall uptime"
              value="99.94%"
              change="+0.12%"
              icon={ShieldCheck}
              positive
            />

            <MetricCard
              title="Monitored endpoints"
              value="12"
              change="+2 this week"
              icon={Server}
              positive
            />

            <MetricCard
              title="Avg. response time"
              value="164 ms"
              change="-8.4%"
              icon={Zap}
              positive
            />

            <MetricCard
              title="Active incidents"
              value="1"
              change="1 investigating"
              icon={TriangleAlert}
              positive={false}
            />
          </section>

          <section className="grid gap-5 xl:grid-cols-3">

            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 xl:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-white">Response time</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Average API response time over the last 24 hours
                  </p>
                </div>

                <span className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300">
                  Last 24 hours <ChevronDown size={13} className="ml-2 inline" />
                </span>
              </div>

              <div className="mt-6 h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={responseData}>
                    <defs>
                      <linearGradient id="responseGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                      </linearGradient>
                    </defs>

                    <CartesianGrid stroke="#1e293b" strokeDasharray="4 4" vertical={false} />

                    <XAxis
                      dataKey="time"
                      stroke="#64748b"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 11 }}
                    />

                    <YAxis
                      stroke="#64748b"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fontSize: 11 }}
                      unit=" ms"
                    />

                    <Tooltip
                      contentStyle={{
                        background: '#0f172a',
                        border: '1px solid #334155',
                        borderRadius: '8px',
                        color: '#fff',
                      }}
                    />

                    <Area
                      type="monotone"
                      dataKey="response"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      fill="url(#responseGradient)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <h3 className="font-semibold text-white">System health</h3>
              <p className="mt-1 text-xs text-slate-500">
                Current monitoring summary
              </p>

              <div className="mt-8 flex flex-col items-center">
                <div className="relative flex h-40 w-40 items-center justify-center rounded-full border-[12px] border-emerald-400/20">
                  <div className="absolute inset-[-12px] rounded-full border-[12px] border-emerald-400 border-r-transparent border-b-transparent rotate-45" />

                  <div className="text-center">
                    <p className="text-3xl font-bold text-white">92%</p>
                    <p className="text-xs text-slate-500">Operational</p>
                  </div>
                </div>
              </div>

              <div className="mt-8 space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Operational</span>
                  <span className="text-white">11 endpoints</span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Degraded</span>
                  <span className="text-amber-400">1 endpoint</span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Offline</span>
                  <span className="text-white">0 endpoints</span>
                </div>
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 p-5">
              <div>
                <h3 className="font-semibold text-white">Monitored endpoints</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Health and performance of your APIs
                </p>
              </div>

              <button className="text-sm font-medium text-blue-400 hover:text-blue-300">
                View all endpoints →
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-slate-950/40 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-medium">Endpoint</th>
                    <th className="px-5 py-4 font-medium">Status</th>
                    <th className="px-5 py-4 font-medium">Uptime</th>
                    <th className="px-5 py-4 font-medium">Response</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-800">
                  {endpoints.map((endpoint) => (
                    <tr key={endpoint.name} className="hover:bg-slate-800/40">
                      <td className="px-5 py-4">
                        <p className="font-medium text-white">{endpoint.name}</p>
                        <p className="mt-1 text-xs text-slate-500">{endpoint.url}</p>
                      </td>

                      <td className="px-5 py-4">
                        <StatusBadge status={endpoint.status} />
                      </td>

                      <td className="px-5 py-4 text-slate-300">{endpoint.uptime}</td>
                      <td className="px-5 py-4 text-slate-300">{endpoint.response}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className="rounded-xl border border-slate-800 bg-slate-900/70">
            <div className="flex items-center justify-between border-b border-slate-800 p-5">
              <div>
                <h3 className="font-semibold text-white">Recent incidents</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Latest detected service issues
                </p>
              </div>

              <button className="text-sm text-blue-400 hover:text-blue-300">
                View all →
              </button>
            </div>

            <div className="divide-y divide-slate-800">
              {incidents.map((incident) => (
                <div key={incident.title} className="flex flex-wrap items-center justify-between gap-3 p-5">
                  <div className="flex items-start gap-3">
                    {incident.status === 'Resolved'
                      ? <CheckCircle2 size={19} className="mt-0.5 text-emerald-400" />
                      : <XCircle size={19} className="mt-0.5 text-amber-400" />
                    }

                    <div>
                      <p className="text-sm font-medium text-white">{incident.title}</p>
                      <p className="mt-1 text-xs text-slate-500">
                        {incident.service} · {incident.time}
                      </p>
                    </div>
                  </div>

                  <StatusBadge status={incident.status} />
                </div>
              ))}
            </div>
          </section>

          <footer className="flex flex-wrap items-center justify-between gap-2 pb-4 text-xs text-slate-600">
            <span>APIWatch · API Monitoring & Reliability Platform</span>
            <span className="flex items-center gap-1">
              <Clock3 size={13} /> Dashboard preview
            </span>
          </footer>

        </div>
      </main>
    </div>
  )
}

export default App
