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
  Settings,
  ShieldCheck,
  TriangleAlert,
  XCircle,
  Zap,
  Eye,
  EyeOff,
  Moon,
  Sun,
  Server,
  Globe,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import { io } from 'socket.io-client'
import api, { API_URL } from './api'
import profileImage from './assets/Profileimage.png'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'



const navigation = [
  { name: 'Overview', icon: LayoutDashboard },
  { name: 'Endpoints', icon: Globe },
  { name: 'Incidents', icon: TriangleAlert },
  { name: 'Analytics', icon: Activity },
]

const DEVELOPER = {
  name: 'Shravani Kanase',
  photo: profileImage,
}

function getInitialTheme() {
  try {
    return localStorage.getItem('apiwatch-theme') === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

function Logo({ large }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="cut flex h-9 w-9 items-center justify-center bg-accent text-on-accent">
        <Activity size={20} />
      </span>
      <span className={`font-mono font-bold tracking-tight text-ink ${large ? 'text-3xl' : 'text-lg'}`}>APIWatch</span>
    </span>
  )
}

function ThemeToggle({ theme, onToggle }) {
  const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'

  return (
    <button type="button" onClick={onToggle} aria-label={label} title={label}
      className="border border-line bg-panel p-2 text-muted hover:border-accent hover:text-accent">
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  )
}

function SiteFooter() {
  return (
    <footer className="border-t border-line bg-panel px-5 py-6">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 text-xs text-muted sm:flex-row">
        <span className="font-mono">APIWatch · API Monitoring & Reliability Platform</span>
        <span>© {new Date().getFullYear()} {DEVELOPER.name}. All rights reserved.</span>
      </div>
    </footer>
  )
}

const features = [
  { icon: Globe, title: 'Scheduled checks', text: 'Every endpoint is tested at the interval you choose.' },
  { icon: ShieldCheck, title: 'Response validation', text: 'Verify status codes and JSON field values, not just uptime.' },
  { icon: TriangleAlert, title: 'Incident tracking', text: 'Failures are recorded, and marked resolved on recovery.' },
  { icon: Activity, title: 'Latency analytics', text: 'P50, P95 and P99 response times with anomaly detection.' },
]

const steps = [
  { title: 'Create an account', text: 'Sign up with your email and password.' },
  { title: 'Add an endpoint', text: 'Enter the API URL, method and check interval.' },
  { title: 'APIWatch monitors it', text: 'Checks run automatically and results are saved.' },
  { title: 'Act on alerts', text: 'See notifications, incidents and trends on your dashboard.' },
]

function LandingPage({ theme, onToggleTheme, onAuth }) {
  const [photoFailed, setPhotoFailed] = useState(false)

  return (
    <div className="min-h-screen bg-page text-ink">
      <header className="sticky top-0 z-40 border-b border-line bg-panel">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-5">
          <Logo />
          <nav className="hidden gap-8 text-sm text-muted md:flex">
            <a href="#about" className="hover:text-accent">What it is</a>
            <a href="#how" className="hover:text-accent">How it works</a>
            <a href="#developer" className="hover:text-accent">Developer</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            <button onClick={() => onAuth('login')} className="border border-line px-3 py-2 text-sm hover:border-accent">Log in</button>
            <button onClick={() => onAuth('register')} className="cut hidden bg-accent px-4 py-2 text-sm font-semibold text-on-accent sm:block">Sign up</button>
          </div>
        </div>
      </header>

      <section id="about" className="tech-grid scroll-mt-16 border-b border-line px-5 py-20 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-accent">// API monitoring platform</p>
        <h1 className="mx-auto mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
          Know when your API breaks, before your users do.
        </h1>
        <p className="mx-auto mt-5 max-w-2xl text-muted">
          APIWatch checks your endpoints automatically, records every response, and shows uptime,
          latency and incidents in one dashboard.
        </p>
        <button onClick={() => onAuth('register')} className="cut mt-8 bg-accent px-6 py-3 text-sm font-semibold text-on-accent hover:brightness-110">
          Get started
        </button>

        <div className="mx-auto mt-14 grid max-w-6xl gap-4 text-left sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, text }) => (
            <div key={title} className="tech border border-line bg-panel p-5">
              <Icon size={22} className="text-accent" />
              <h3 className="mt-4 font-semibold">{title}</h3>
              <p className="mt-2 text-sm text-muted">{text}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl scroll-mt-16 px-5 py-20">
        <h2 className="text-center text-3xl font-bold">How it works</h2>
        <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <li key={step.title} className="border border-line border-t-2 border-t-accent bg-panel p-5">
              <span className="font-mono text-2xl font-bold text-accent">0{index + 1}</span>
              <h3 className="mt-3 font-semibold">{step.title}</h3>
              <p className="mt-2 text-sm text-muted">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="developer" className="tech-grid scroll-mt-16 border-t border-line px-5 py-20">
        <div className="text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-accent">// meet the developer</p>
          <h2 className="mx-auto mt-4 max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl">
            The mind behind the monitor.
          </h2>
        </div>

        <div className="tech mx-auto mt-14 max-w-4xl border border-line bg-panel">
          <div className="flex items-center justify-between border-b border-line bg-soft px-4 py-2 font-mono text-xs text-muted">
            <span>~/apiwatch/developer.profile</span>
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 animate-pulse bg-ok" /> 200 OK
            </span>
          </div>

          <div className="grid items-center gap-10 p-8 md:grid-cols-[auto_1fr] md:p-10">
            <div className="relative mx-auto h-56 w-56">
              <div className="absolute inset-0 translate-x-3 translate-y-3 border-2 border-accent" />
              {photoFailed ? (
                <div className="relative flex h-full w-full items-center justify-center bg-soft font-mono text-5xl text-accent">
                  SK
                </div>
              ) : (
                <img
                  src={DEVELOPER.photo}
                  alt={DEVELOPER.name}
                  onError={() => setPhotoFailed(true)}
                  className="relative h-full w-full bg-soft object-cover"
                />
              )}
            </div>

            <div className="text-center md:text-left">
              <h3 className="text-3xl font-bold tracking-tight">{DEVELOPER.name}</h3>
              <p className="mt-2 font-mono text-sm text-accent">&gt; Developer of APIWatch</p>
              <p className="mt-4 text-muted">
                Shravani built APIWatch so that a failing API gets noticed early: automated checks,
                clear incidents and latency insights, all in one dashboard.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-2 font-mono text-xs md:justify-start">
                {['React', 'MongoDB', 'Socket.IO', 'REST APIs'].map((skill) => (
                  <span key={skill} className="border border-line bg-soft px-3 py-1.5 hover:border-accent hover:text-accent">
                    {skill}
                  </span>
                ))}
              </div>
              <button onClick={() => onAuth('register')} className="cut mt-8 bg-accent px-6 py-3 text-sm font-semibold text-on-accent hover:brightness-110">
                Try APIWatch
              </button>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  )
}

function Notice({ title, message, onClose }) {
  return (
    <div role="alert" className="flex items-start gap-3 border border-bad/40 border-l-4 border-l-bad bg-panel p-3 text-left shadow-lg">
      <TriangleAlert size={18} className="mt-0.5 shrink-0 text-bad" />
      <div className="min-w-0 flex-1">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-bad">{title}</p>
        <p className="mt-1 break-words text-sm text-ink">{message}</p>
      </div>
      {onClose && (
        <button type="button" onClick={onClose} aria-label="Dismiss" className="text-muted hover:text-ink">
          <XCircle size={16} />
        </button>
      )}
    </div>
  )
}

// Replaces the browser's validation bubble with our own alert.
function showInvalid(setError) {
  return (event) => {
    event.preventDefault()
    const field = event.target
    if (field !== field.form.querySelector(':invalid')) return
    const label = field.dataset.label || field.getAttribute('aria-label')
    setError(`${label}: ${field.validationMessage}`)
    field.focus()
  }
}

function ConfirmDialog({ name, onCancel, onConfirm }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="w-full max-w-sm border border-line border-t-4 border-t-bad bg-panel shadow-2xl">
        <div className="p-5">
          <p className="font-mono text-xs uppercase tracking-wider text-bad">Destructive action</p>
          <h2 id="confirm-title" className="mt-2 text-lg font-semibold text-ink">Delete endpoint?</h2>
          <p className="mt-2 break-words text-sm text-muted">
            <span className="font-semibold text-ink">{name}</span> will be removed. This cannot be undone.
          </p>
        </div>
        <div className="flex justify-end gap-3 border-t border-line bg-soft px-5 py-3">
          <button type="button" autoFocus onClick={onCancel} className="border border-line bg-panel px-4 py-2 text-sm text-ink hover:border-accent">
            Cancel
          </button>
          <button type="button" onClick={onConfirm} className="cut bg-bad px-4 py-2 text-sm font-semibold text-on-accent hover:brightness-110">
            Delete
          </button>
        </div>
      </div>
    </div>
  )
}

function MetricCard({ title, value, change, icon: Icon, positive }) {
  return (
    <div className=" border border-line bg-panel p-5">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted">{title}</p>
        <Icon size={19} className="text-muted" />
      </div>

      <div className="mt-4 flex items-end justify-between gap-2">
        <h2 className="text-2xl font-semibold tracking-tight text-ink">
          {value}
        </h2>

        <span className={`flex items-center gap-1 text-xs ${positive ? 'text-ok' : 'text-bad'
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
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium ${operational || resolved
        ? 'bg-ok/10 text-ok'
        : 'bg-warn/10 text-warn'
      }`}>
      {operational || resolved
        ? <CheckCircle2 size={13} />
        : <TriangleAlert size={13} />}
      {status}
    </span>
  )
}

function App() {
  const [notifications, setNotifications] = useState([])
  const unreadNotifications = notifications.filter((item) => !item.isRead).length
  const [notificationPanelOpen, setNotificationPanelOpen] = useState(false)

  const [activePage, setActivePage] = useState('Overview')
  const [incidentFilter, setIncidentFilter] = useState('All')
  const [analyticsRange, setAnalyticsRange] = useState('7d')
  const [analyticsNow, setAnalyticsNow] = useState(0)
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
  const [showPassword, setShowPassword] = useState(false)
  const [publicView, setPublicView] = useState('home')
  const [theme, setTheme] = useState(getInitialTheme)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try {
      localStorage.setItem('apiwatch-theme', theme)
    } catch {
      // Storage can be blocked; the toggle still works for this visit.
    }
  }, [theme])

  const toggleTheme = () => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))

  const openAuth = (mode) => {
    setAuthMode(mode)
    setAuthError('')
    setShowPassword(false)
    setPublicView('auth')
    window.scrollTo(0, 0)
  }

  // Real endpoint records loaded from the backend.
  const [endpoints, setEndpoints] = useState([])
  const [endpointsLoading, setEndpointsLoading] = useState(false)
  const [endpointsError, setEndpointsError] = useState('')
  const [checkingEndpointId, setCheckingEndpointId] = useState(null)
  const [checkError, setCheckError] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)
  const [monitoringResults, setMonitoringResults] = useState([])
  const [incidents, setIncidents] = useState([])
  const [historyLoading, setHistoryLoading] = useState(false)

  const [endpointModalOpen, setEndpointModalOpen] = useState(false)
  const [endpointFormLoading, setEndpointFormLoading] = useState(false)
  const [endpointFormError, setEndpointFormError] = useState('')
  const [endpointForm, setEndpointForm] = useState({
    name: '',
    url: '',
    method: 'GET',
    interval: 60,
    isActive: true,
    expectedStatusCode: '',
    jsonAssertionPath: '',
    jsonAssertionValue: '',
  })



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

  // Load persisted notifications from MongoDB.
  useEffect(() => {
    if (!user) return

    let isMounted = true

    const loadNotifications = async () => {
      try {
        const response = await api.get('/endpoints/notifications')
        if (isMounted) {
          setNotifications(response.data.notifications || [])
        }
      } catch (error) {
        console.error('Unable to load notifications:', error.message)
      }
    }

    loadNotifications()

    return () => {
      isMounted = false
    }
  }, [user])

  // Connect to authenticated real-time monitoring updates.
  useEffect(() => {
    if (!user) return

    let isCancelled = false

    const socket = io(API_URL, {
      auth: (callback) => {
        api.post('/auth/socket-token')
          .then((response) => {
            callback({ token: response.data.token })
          })
          .catch((error) => {
            console.error('Unable to obtain socket token:', error.message)
            callback({})
          })
      },
      transports: ['websocket'],
      autoConnect: false,
    })

    socket.on('connect', () => {
      console.log('APIWatch live connection established')
    })

    socket.on('connect_error', (error) => {
      console.error('Live connection failed:', error.message)
    })

    socket.on('monitoring:update', async (event) => {
      const endpoint = endpoints.find(
        (item) => String(item._id) === String(event.endpointId)
      )

      try {
        const response = await api.get('/endpoints/notifications')
        setNotifications(response.data.notifications || [])
      } catch (error) {
        console.error('Unable to refresh notifications:', error.message)
      }

      try {
        const [historyResponse, incidentsResponse] = await Promise.all([
          api.get(`/endpoints/${event.endpointId}/results`),
          api.get('/endpoints/incidents'),
        ])

        const updatedHistory = (historyResponse.data.results || []).map(
          (result) => ({
            ...result,
            endpointName: endpoint?.name || 'Endpoint',
          })
        )

        setMonitoringResults((current) => [
          ...current.filter(
            (result) => String(result.endpoint) !== String(event.endpointId)
          ),
          ...updatedHistory,
        ].sort((a, b) => new Date(a.checkedAt) - new Date(b.checkedAt)))

        setIncidents(incidentsResponse.data.incidents || [])
      } catch (error) {
        console.error('Unable to refresh live monitoring data:', error.message)
      }
    })

    if (!isCancelled) socket.connect()

    return () => {
      isCancelled = true
      socket.disconnect()
    }
  }, [user, endpoints])

  // Load the logged-in user's endpoints from MongoDB.
  useEffect(() => {
    if (!user) return

    let isMounted = true

    const loadEndpoints = async () => {
      setEndpointsLoading(true)
      setEndpointsError('')

      try {
        const response = await api.get('/endpoints')

        if (isMounted) {
          setEndpoints(response.data.endpoints)
        }
      } catch (error) {
        if (isMounted) {
          setEndpointsError(
            error.response?.data?.message ||
            'Unable to load your endpoints.'
          )
        }
      } finally {
        if (isMounted) {
          setEndpointsLoading(false)
        }
      }
    }

    loadEndpoints()

    return () => {
      isMounted = false
    }
  }, [user])

  // Automatically refresh monitoring history every 15 seconds.
  useEffect(() => {
    if (!user || endpoints.length === 0) return

    let isMounted = true
    let isLoading = false
    let hasLoaded = false

    const loadMonitoringHistory = async () => {
      if (isLoading) return
      isLoading = true

      if (!hasLoaded) setHistoryLoading(true)

      try {
        const histories = await Promise.all(
          endpoints.map(async (endpoint) => {
            try {
              const response = await api.get(
                `/endpoints/${endpoint._id}/results`
              )

              return response.data.results.map((result) => ({
                ...result,
                endpointName: endpoint.name,
              }))
            } catch {
              return []
            }
          })
        )

        if (isMounted) {
          const combined = histories.flat().sort(
            (a, b) => new Date(a.checkedAt) - new Date(b.checkedAt)
          )
          setMonitoringResults(combined)
          setAnalyticsNow(Date.now())
        }
      } catch (error) {
        console.error('Unable to refresh monitoring history:', error.message)
      } finally {
        isLoading = false
        hasLoaded = true
        if (isMounted) setHistoryLoading(false)
      }
    }

    loadMonitoringHistory()
    const refreshTimer = setInterval(loadMonitoringHistory, 15000)

    return () => {
      isMounted = false
      clearInterval(refreshTimer)
    }
  }, [user, endpoints])

  // Automatically refresh incidents every 15 seconds.
  useEffect(() => {
    if (!user) return

    let isMounted = true
    let isLoading = false

    const loadIncidents = async () => {
      if (isLoading) return
      isLoading = true

      try {
        const response = await api.get('/endpoints/incidents')
        if (isMounted) {
          setIncidents(response.data.incidents || [])
        }
      } catch (error) {
        console.error('Unable to refresh incidents:', error.message)
      } finally {
        isLoading = false
      }
    }

    loadIncidents()
    const refreshTimer = setInterval(loadIncidents, 15000)

    return () => {
      isMounted = false
      clearInterval(refreshTimer)
    }
  }, [user, endpoints])

  const responseData = monitoringResults.map((result) => ({
    time: new Date(result.checkedAt).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    }),
    response: result.responseTime,
    endpointName: result.endpointName,
    statusCode: result.statusCode,
  }))

  // Apply the selected time range only to Analytics.
  const analyticsWindowMs = {
    '24h': 24 * 60 * 60 * 1000,
    '7d': 7 * 24 * 60 * 60 * 1000,
    '30d': 30 * 24 * 60 * 60 * 1000,
  }[analyticsRange]

  const analyticsResults = monitoringResults.filter((result) => {
    const checkedAt = new Date(result.checkedAt).getTime()
    return Number.isFinite(checkedAt) &&
      checkedAt >= analyticsNow - analyticsWindowMs
  })

  const analyticsResponseData = analyticsResults.map((result) => ({
    time: new Date(result.checkedAt).toLocaleString([], {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }),
    response: result.responseTime,
    endpointName: result.endpointName,
    statusCode: result.statusCode,
  }))

  const averageResponseTime = monitoringResults.length
    ? Math.round(
      monitoringResults.reduce((total, result) => total + result.responseTime, 0) /
      monitoringResults.length
    )
    : null

  const calculatePercentile = (values, percentile) => {
    if (!values.length) return null
    const index = Math.ceil((percentile / 100) * values.length) - 1
    return Math.round(values[Math.max(0, index)])
  }

  // Date-range-specific Analytics metrics.
  const analyticsSuccessfulResponseTimes = analyticsResults
    .filter((result) => result.isSuccess && Number.isFinite(result.responseTime))
    .map((result) => result.responseTime)
    .sort((a, b) => a - b)

  const analyticsP50ResponseTime = calculatePercentile(analyticsSuccessfulResponseTimes, 50)
  const analyticsP95ResponseTime = calculatePercentile(analyticsSuccessfulResponseTimes, 95)
  const analyticsP99ResponseTime = calculatePercentile(analyticsSuccessfulResponseTimes, 99)

  const analyticsMaximumResponseTime = analyticsSuccessfulResponseTimes.length
    ? Math.round(Math.max(...analyticsSuccessfulResponseTimes))
    : null

  const analyticsAverageResponseTime = analyticsSuccessfulResponseTimes.length
    ? Math.round(
      analyticsSuccessfulResponseTimes.reduce((sum, value) => sum + value, 0) /
      analyticsSuccessfulResponseTimes.length
    )
    : null

  const analyticsSuccessfulCount = analyticsResults.filter(
    (result) => result.isSuccess
  ).length

  const analyticsFailedCount = analyticsResults.length - analyticsSuccessfulCount

  const analyticsEndpointPerformance = endpoints.map((endpoint) => {
    const results = analyticsResults.filter(
      (result) => String(result.endpoint) === String(endpoint._id)
    )
    const successful = results.filter((result) => result.isSuccess)
    const latencies = successful
      .filter((result) => Number.isFinite(result.responseTime))
      .map((result) => result.responseTime)
      .sort((a, b) => a - b)

    return {
      ...endpoint,
      totalChecks: results.length,
      successfulChecks: successful.length,
      failedChecks: results.length - successful.length,
      successRate: results.length
        ? Math.round((successful.length / results.length) * 100)
        : null,
      averageResponseTime: latencies.length
        ? Math.round(latencies.reduce((sum, value) => sum + value, 0) / latencies.length)
        : null,
      p95ResponseTime: calculatePercentile(latencies, 95),
    }
  })

  // Calculate health using the latest recorded check for each endpoint.
  const latestResultsByEndpoint = monitoringResults.reduce((latest, result) => {
    const endpointId = String(result.endpoint)
    const previous = latest[endpointId]

    if (!previous || new Date(result.checkedAt) > new Date(previous.checkedAt)) {
      latest[endpointId] = result
    }

    return latest
  }, {})

  const operationalEndpoints = endpoints.filter(
    (endpoint) => latestResultsByEndpoint[String(endpoint._id)]?.isSuccess === true
  )

  const degradedEndpoints = endpoints.filter(
    (endpoint) => latestResultsByEndpoint[String(endpoint._id)]?.isSuccess === false
  )

  const uncheckedEndpoints = endpoints.length -
    operationalEndpoints.length - degradedEndpoints.length

  const checkedEndpointCount =
    operationalEndpoints.length + degradedEndpoints.length

  const systemHealthPercentage = checkedEndpointCount
    ? Math.round(operationalEndpoints.length / checkedEndpointCount * 100)
    : 0

  const recentSuccessRate = monitoringResults.length
    ? Math.round(
      monitoringResults.filter((result) => result.isSuccess).length /
      monitoringResults.length * 100
    )
    : null

  const handleCheckNow = async (endpoint) => {
    setCheckingEndpointId(endpoint._id)
    setCheckError('')

    try {
      await api.post(`/endpoints/${endpoint._id}/check`)

      const response = await api.get(`/endpoints/${endpoint._id}/results`)
      const updatedResults = response.data.results.map((result) => ({
        ...result,
        endpointName: endpoint.name,
      }))

      setMonitoringResults((current) => {
        const otherResults = current.filter(
          (result) => result.endpoint !== endpoint._id
        )

        return [...otherResults, ...updatedResults].sort(
          (a, b) => new Date(a.checkedAt) - new Date(b.checkedAt)
        )
      })

      const incidentResponse = await api.get('/endpoints/incidents')
      setIncidents(incidentResponse.data.incidents || [])
    } catch (error) {
      setCheckError(
        error.response?.data?.message || 'The monitoring check failed.'
      )
    } finally {
      setCheckingEndpointId(null)
    }
  }

  const handleToggleEndpoint = async (endpoint) => {
    try {
      const response = await api.patch(`/endpoints/${endpoint._id}`, {
        isActive: !endpoint.isActive,
      })

      setEndpoints((current) =>
        current.map((item) =>
          item._id === endpoint._id ? response.data.endpoint : item
        )
      )
    } catch (error) {
      setCheckError(
        error.response?.data?.message || 'Unable to update endpoint status.'
      )
    }
  }

  const handleDeleteEndpoint = async (endpoint) => {
    setPendingDelete(null)

    try {
      await api.delete(`/endpoints/${endpoint._id}`)
      setEndpoints((current) =>
        current.filter((item) => item._id !== endpoint._id)
      )
      setMonitoringResults((current) =>
        current.filter((result) => result.endpoint !== endpoint._id)
      )
    } catch (error) {
      setCheckError(
        error.response?.data?.message || 'Unable to delete endpoint.'
      )
    }
  }

  const handleCreateEndpoint = async (event) => {
    event.preventDefault()
    setEndpointFormError('')
    setEndpointFormLoading(true)

    try {
      let expectedValue

      if (endpointForm.jsonAssertionPath.trim()) {
        try {
          expectedValue = JSON.parse(endpointForm.jsonAssertionValue)
        } catch {
          setEndpointFormError('Enter a valid JSON value, such as "healthy", 200, or true.')
          setEndpointFormLoading(false)
          return
        }
      }

      const response = await api.post('/endpoints', {
        name: endpointForm.name,
        url: endpointForm.url,
        method: endpointForm.method,
        interval: Number(endpointForm.interval),
        isActive: endpointForm.isActive,
        expectedStatusCode: endpointForm.expectedStatusCode
          ? Number(endpointForm.expectedStatusCode)
          : null,
        jsonAssertions: endpointForm.jsonAssertionPath.trim()
          ? [{
            path: endpointForm.jsonAssertionPath.trim(),
            expectedValue,
          }]
          : [],
      })

      setEndpoints((current) => [response.data.endpoint, ...current])
      setEndpointModalOpen(false)
      setEndpointForm({
        name: '',
        url: '',
        method: 'GET',
        interval: 60,
        isActive: true,
        expectedStatusCode: '',
        jsonAssertionPath: '',
        jsonAssertionValue: '',
      })
    } catch (error) {
      setEndpointFormError(
        error.response?.data?.message || 'Unable to register endpoint.'
      )
    } finally {
      setEndpointFormLoading(false)
    }
  }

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
      setNotifications([])
      setEndpoints([])
      setMonitoringResults([])
      setIncidents([])
      setAuthForm({
        name: '',
        email: '',
        password: '',
      })
      setAuthMode('login')
      setAuthError('')
      setShowPassword(false)
      setPublicView('home')
    } catch {
      setAuthError('Unable to log out. Please check your connection.')
    }
  }

  if (authChecking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-page text-ink">
        <div className="text-center">
          <Activity size={34} className="mx-auto animate-pulse text-accent" />
          <p className="mt-4 text-sm">Restoring your APIWatch session...</p>
        </div>
      </div>
    )
  }

  if (!user) {
    if (publicView === 'home') {
      return <LandingPage theme={theme} onToggleTheme={toggleTheme} onAuth={openAuth} />
    }

    const isLogin = authMode === 'login'
    const canSubmit = authForm.email && authForm.password &&
      (isLogin || (authForm.name && authForm.password.length >= 8))
    const field = 'w-full border border-line bg-field px-3 py-3 text-sm text-ink outline-none placeholder:text-muted focus:border-accent'
    const update = (key) => (event) => setAuthForm({ ...authForm, [key]: event.target.value })

    return (
      <div className="tech-grid flex min-h-screen flex-col bg-page text-ink">
        <div className="flex items-center justify-between px-5 py-4">
          <button type="button" onClick={() => setPublicView('home')} className="font-mono text-sm text-muted hover:text-accent">
            ← Home
          </button>
          <ThemeToggle theme={theme} onToggle={toggleTheme} />
        </div>

        <main className="flex flex-1 items-center justify-center px-4 pb-10">
          <div className="w-full max-w-sm space-y-3">
            <div className="tech border border-line bg-panel px-8 py-10">
              <div className="mb-8 text-center">
                <Logo large />
                {!isLogin && (
                  <p className="mt-4 text-sm font-medium text-muted">
                    Sign up to monitor your APIs and catch failures early.
                  </p>
                )}
              </div>

              <form onSubmit={handleAuthSubmit} onInvalidCapture={showInvalid(setAuthError)} onChange={() => setAuthError('')} className="space-y-2 [&_:user-invalid]:border-bad">
                <input type="email" aria-label="Email address" autoComplete="email" required
                  value={authForm.email} onChange={update('email')} placeholder="Email address" className={field} />

                {!isLogin && (
                  <input type="text" aria-label="Full name" autoComplete="name" required minLength={2} maxLength={80}
                    value={authForm.name} onChange={update('name')} placeholder="Full name" className={field} />
                )}

                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    aria-label="Password"
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                    required
                    minLength={isLogin ? undefined : 8}
                    maxLength={72}
                    value={authForm.password}
                    onChange={update('password')}
                    placeholder={isLogin ? 'Password' : 'Password (8+ characters)'}
                    className={`${field} pr-11`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted hover:text-accent"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                {authError && (
                  <Notice title="Authentication error" message={authError} />
                )}

                <div className="pt-3">
                  <button type="submit" disabled={authLoading || !canSubmit}
                    className="cut w-full bg-accent py-2.5 text-sm font-semibold text-on-accent hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
                    {authLoading ? 'Please wait...' : isLogin ? 'Log in' : 'Sign up'}
                  </button>
                </div>
              </form>
            </div>

            <div className="border border-line bg-panel py-5 text-center text-sm">
              {isLogin ? "Don't have an account?" : 'Have an account?'}
              <button type="button" onClick={() => openAuth(isLogin ? 'register' : 'login')}
                className="ml-2 font-semibold text-accent hover:underline">
                {isLogin ? 'Sign up' : 'Log in'}
              </button>
            </div>
          </div>
        </main>

        <SiteFooter />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-page text-ink">

      <aside className="fixed inset-y-0 left-0 hidden w-64 flex-col border-r border-line bg-panel lg:flex">

        <div className="flex h-20 items-center gap-3 border-b border-line px-6">
          <div className="flex h-9 w-9 items-center justify-center bg-accent">
            <Activity size={21} className="text-ink" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-ink">APIWatch</h1>
            <p className="text-xs text-muted">Monitor with confidence</p>
          </div>
        </div>

        <div className="px-4 py-7">
          <p className="mb-3 px-3 text-xs font-semibold uppercase tracking-wider text-muted">
            Workspace
          </p>

          <nav className="space-y-1">
            {navigation.map((item) => {
              const Icon = item.icon

              return (
                <button
                  key={item.name}
                  onClick={() => setActivePage(item.name)}
                  className={`flex w-full items-center gap-3 px-3 py-3 text-sm transition ${activePage === item.name
                      ? 'bg-accent/10 font-medium text-accent'
                      : 'text-muted hover:bg-soft hover:text-ink'
                    }`}
                >
                  <Icon size={18} />
                  {item.name}
                </button>
              )
            })}
          </nav>

          <p className="mb-3 mt-9 px-3 text-xs font-semibold uppercase tracking-wider text-muted">
            Preferences
          </p>

          <button className="flex w-full items-center gap-3 px-3 py-3 text-sm text-muted hover:bg-soft hover:text-ink">
            <Settings size={18} />
            Settings
          </button>
        </div>

        <div className="mt-auto border-t border-line p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center bg-accent/20 font-semibold text-accent">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-ink">{user.name}</p>
              <p className="truncate text-xs text-muted">{user.email}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="mt-4 flex w-full items-center gap-2 px-3 py-2 text-sm text-muted transition hover:bg-soft hover:text-ink"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      <main className="min-w-0 lg:ml-64">

        <header className="flex h-20 items-center justify-between border-b border-line bg-panel px-5 sm:px-8">
          <div>
            <p className="text-xs text-muted">Workspace / {activePage}</p>
            <h2 className="mt-1 text-lg font-semibold text-ink">{activePage}</h2>
          </div>

          <div className="flex items-center gap-3">

            <ThemeToggle theme={theme} onToggle={toggleTheme} />

            <div className="relative">
              <button
                onClick={() => setNotificationPanelOpen((open) => !open)}
                aria-label="Toggle notifications"
                className="relative border border-line p-2 text-muted hover:bg-soft"
              >
                <Bell size={18} />
                {unreadNotifications > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center bg-accent px-1 text-[10px] font-semibold text-on-accent">
                    {unreadNotifications > 99 ? '99+' : unreadNotifications}
                  </span>
                )}
              </button>

              {notificationPanelOpen && (
                <div className="absolute right-0 z-50 mt-3 w-80 max-w-[calc(100vw-2rem)] overflow-hidden border border-line bg-panel shadow-2xl sm:w-96">
                  <div className="flex items-center justify-between border-b border-line px-4 py-3">
                    <h3 className="font-semibold text-ink">Notifications</h3>
                    <button
                      onClick={async () => {
                        try {
                          await api.delete('/endpoints/notifications')
                          setNotifications([])
                        } catch (error) {
                          console.error('Unable to clear notifications:', error.message)
                        }
                      }}
                      className="text-xs text-accent hover:text-accent"
                    >
                      Clear all
                    </button>
                  </div>

                  <div className="max-h-96 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-sm text-muted">
                        No notifications yet. Monitoring updates will appear here.
                      </p>
                    ) : (
                      notifications.map((notification) => (
                        <div
                          key={notification._id || notification.id}
                          onClick={async () => {
                            if (!notification.isRead && notification._id) {
                              try {
                                await api.patch(`/endpoints/notifications/${notification._id}/read`)
                                setNotifications((current) =>
                                  current.map((item) =>
                                    item._id === notification._id
                                      ? { ...item, isRead: true }
                                      : item
                                  )
                                )
                              } catch (error) {
                                console.error('Unable to mark notification as read:', error.message)
                              }
                            }
                          }}
                          className={`flex gap-3 border-b border-line px-4 py-3 cursor-pointer ${notification.isRead ? '' : 'bg-soft'
                            }`}
                        >
                          {notification.isSuccess ? (
                            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-ok" />
                          ) : (
                            <TriangleAlert size={18} className="mt-0.5 shrink-0 text-bad" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-ink">
                              {notification.endpoint?.name || notification.endpointName || 'Endpoint'}
                            </p>
                            <p className={`mt-1 text-xs ${notification.isSuccess ? 'text-ok' : 'text-bad'
                              }`}>
                              {notification.message}
                            </p>
                            {Number.isFinite(notification.responseTime) && (
                              <p className="mt-1 text-xs text-muted">
                                Response: {notification.responseTime} ms
                              </p>
                            )}
                            <p className="mt-1 text-xs text-muted">
                              {new Date(notification.createdAt).toLocaleString()}
                            </p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <button
              onClick={() => {
                setEndpointModalOpen(true)
                setEndpointFormError('')
              }}
              className="flex items-center gap-2 bg-accent px-3 py-2 text-sm font-medium text-on-accent hover:brightness-110"
            >
              <Plus size={16} />
              <span className="hidden sm:inline">Add endpoint</span>
            </button>
          </div>
        </header>

        <nav className="flex overflow-x-auto border-b border-line bg-panel lg:hidden">
          {navigation.map((item) => (
            <button key={item.name} onClick={() => setActivePage(item.name)}
              className={`border-b-2 px-4 py-3 text-sm ${activePage === item.name ? 'border-accent text-accent' : 'border-transparent text-muted'}`}>
              {item.name}
            </button>
          ))}
          <button onClick={handleLogout} className="ml-auto px-4 py-3 text-sm text-muted">Sign out</button>
        </nav>

        <div className="space-y-7 p-5 sm:p-8">

          {activePage === 'Overview' ? (
            <>
              <section className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="text-2xl font-semibold text-ink">
                    Good to see you, {user.name.split(' ')[0]}!
                  </h2>
                  <p className="mt-1 text-sm text-muted">
                    Here's what's happening with your APIs today.
                  </p>
                </div>

                <div className="flex items-center gap-2 text-xs text-muted">
                  <span className="h-2 w-2 bg-ok" />
                  Database-backed data
                  <span className="text-muted">•</span>
                  Recent checks
                </div>
              </section>

              <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <MetricCard
                  title="Recent check success"
                  value={recentSuccessRate === null ? '—' : `${recentSuccessRate}%`}
                  change={`${monitoringResults.length} recorded checks`}
                  icon={ShieldCheck}
                  positive={recentSuccessRate !== null && recentSuccessRate >= 95}
                />

                <MetricCard
                  title="Monitored endpoints"
                  value={String(endpoints.length)}
                  change="In your workspace"
                  icon={Server}
                  positive
                />

                <MetricCard
                  title="Avg. response time"
                  value={averageResponseTime === null ? '—' : `${averageResponseTime} ms`}
                  change={monitoringResults.length ? `${monitoringResults.length} recorded checks` : 'No checks recorded'}
                  icon={Zap}
                  positive
                />

                <MetricCard
                  title="Active incidents"
                  value={String(incidents.filter((incident) => incident.status === 'open').length)}
                  change={incidents.length ? `${incidents.filter((incident) => incident.status === 'open').length} ongoing` : 'No incidents recorded'}
                  icon={TriangleAlert}
                  positive={incidents.every((incident) => incident.status !== 'open')}
                />
              </section>

              <section className="grid gap-5 xl:grid-cols-3">

                <div className=" border border-line bg-panel p-5 xl:col-span-2">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-ink">Response time</h3>
                      <p className="mt-1 text-xs text-muted">
                        Response times from recent recorded checks
                      </p>
                    </div>

                    <span className=" border border-line px-3 py-1.5 text-xs text-ink">
                      Recent checks <ChevronDown size={13} className="ml-2 inline" />
                    </span>
                  </div>

                  <div className="mt-6 h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={responseData}>
                        <defs>
                          <linearGradient id="responseGradient" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="var(--color-accent)" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="var(--color-accent)" stopOpacity={0} />
                          </linearGradient>
                        </defs>

                        <CartesianGrid stroke="var(--color-line)" strokeDasharray="4 4" vertical={false} />

                        <XAxis
                          dataKey="time"
                          stroke="var(--color-muted)"
                          tickLine={false}
                          axisLine={false}
                          tick={{ fontSize: 11 }}
                        />

                        <YAxis
                          stroke="var(--color-muted)"
                          tickLine={false}
                          axisLine={false}
                          tick={{ fontSize: 11 }}
                          unit=" ms"
                        />

                        <Tooltip
                          contentStyle={{
                            background: 'var(--color-panel)',
                            border: '1px solid var(--color-line)',
                            borderRadius: 0,
                            color: 'var(--color-ink)',
                          }}
                        />

                        <Area
                          type="monotone"
                          dataKey="response"
                          stroke="var(--color-accent)"
                          strokeWidth={2}
                          fill="url(#responseGradient)"
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                    {!historyLoading && responseData.length === 0 && (
                      <p className="mt-2 text-center text-xs text-muted">
                        No monitoring history yet. Run a check to see response times here.
                      </p>
                    )}
                    {historyLoading && (
                      <p className="mt-2 text-center text-xs text-muted">
                        Loading monitoring history...
                      </p>
                    )}
                  </div>
                  <div className="mt-5 border-t border-line pt-4">
                    <h4 className="mb-3 text-sm font-semibold text-ink">Recent Synthetic Test Results</h4>
                    <div className="space-y-3">
                      {monitoringResults.filter((result) => result.assertionResults?.length).slice(-5).reverse().map((result) => (
                        <div key={result._id || `${result.endpoint}-${result.checkedAt}`} className=" border border-line bg-soft p-3">
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <span className="text-xs text-ink">{result.endpointName || 'API endpoint'}</span>
                            <span className={`text-xs font-medium ${result.isSuccess ? 'text-ok' : 'text-bad'}`}>
                              {result.isSuccess ? 'Passed' : 'Failed'}
                            </span>
                          </div>
                          {result.assertionResults.map((assertion, index) => (
                            <div key={`${assertion.path}-${index}`} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="text-muted">{assertion.path} = {JSON.stringify(assertion.expectedValue)}</span>
                              <span className={assertion.passed ? 'text-ok' : 'text-bad'}>
                                {assertion.passed ? '✓ Match' : `✕ Actual: ${JSON.stringify(assertion.actualValue)}`}
                              </span>
                            </div>
                          ))}
                        </div>
                      ))}
                      {!monitoringResults.some((result) => result.assertionResults?.length) && (
                        <p className="text-xs text-muted">No synthetic assertion results yet. Run a check on an endpoint with JSON assertions.</p>
                      )}
                    </div>
                  </div>

                  <div className="mt-5 border-t border-line pt-4">
                    <div className="mb-3 flex items-center justify-between">
                      <h4 className="text-sm font-semibold text-ink">Performance Anomalies</h4>
                      <span className=" bg-warn/10 px-2 py-1 text-xs text-warn">
                        {monitoringResults.filter((result) => result.anomalyDetected).length} detected
                      </span>
                    </div>

                    <div className="space-y-3">
                      {monitoringResults
                        .filter((result) => result.anomalyDetected)
                        .slice(-5)
                        .reverse()
                        .map((result) => (
                          <div key={result._id || `${result.endpoint}-${result.checkedAt}`} className=" border border-warn/20 bg-warn/5 p-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-sm font-medium text-ink">
                                {result.endpointName || 'API endpoint'}
                              </span>
                              <span className="text-xs font-semibold text-warn">Performance anomaly</span>
                            </div>
                            <div className="mt-3 grid grid-cols-2 gap-3">
                              <div>
                                <p className="text-xs text-muted">Response time</p>
                                <p className="mt-1 text-sm font-semibold text-ink">{result.responseTime} ms</p>
                              </div>
                              <div>
                                <p className="text-xs text-muted">Historical baseline</p>
                                <p className="mt-1 text-sm font-semibold text-ink">
                                  {result.baselineResponseTime ?? '—'}{result.baselineResponseTime != null ? ' ms' : ''}
                                </p>
                              </div>
                            </div>
                            <p className="mt-2 text-xs text-warn">{result.anomalyReason || 'Unusual response time detected.'}</p>
                            <p className="mt-2 text-xs text-muted">
                              {new Date(result.checkedAt).toLocaleString()}
                            </p>
                          </div>
                        ))}

                      {!monitoringResults.some((result) => result.anomalyDetected) && (
                        <p className="text-xs text-muted">
                          No performance anomalies detected. Anomalies will appear after sufficient monitoring history is available.
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className=" border border-line bg-panel p-5">
                  <h3 className="font-semibold text-ink">System health</h3>
                  <p className="mt-1 text-xs text-muted">
                    Current monitoring summary
                  </p>

                  <div className="mt-8 flex flex-col items-center">
                    <div
                      className="flex h-40 w-40 items-center justify-center rounded-full p-3"
                      style={{
                        background: `conic-gradient(var(--color-ok) ${systemHealthPercentage}%, var(--color-line) 0)`,
                      }}
                    >
                      <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-panel">
                        <p className="text-3xl font-bold text-ink">
                          {checkedEndpointCount ? `${systemHealthPercentage}%` : '—'}
                        </p>
                        <p className="text-xs text-muted">Operational</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-8 space-y-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted">Operational</span>
                      <span className="text-ok">{operationalEndpoints.length} endpoints</span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted">Degraded</span>
                      <span className="text-warn">{degradedEndpoints.length} endpoints</span>
                    </div>

                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted">Awaiting first check</span>
                      <span className="text-ink">{uncheckedEndpoints} endpoints</span>
                    </div>
                  </div>
                </div>
              </section>

              <section className="tech overflow-hidden border border-line bg-panel">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5">
                  <div>
                    <h3 className="font-semibold text-ink">Monitored endpoints</h3>
                    <p className="mt-1 text-xs text-muted">
                      Health and performance of your APIs
                    </p>
                  </div>

                  <button onClick={() => setActivePage("Endpoints")} className="text-sm font-medium text-accent hover:text-accent">
                    View all endpoints →
                  </button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full min-w-[650px] text-left text-sm">
                    <thead className="bg-soft text-xs uppercase text-muted">
                      <tr>
                        <th className="px-5 py-4 font-medium">Endpoint</th>
                        <th className="px-5 py-4 font-medium">Method</th>
                        <th className="px-5 py-4 font-medium">Check interval</th>
                        <th className="px-5 py-4 font-medium">Status</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-line">
                      {endpointsLoading ? (
                        <tr>
                          <td colSpan={4} className="px-5 py-8 text-center text-sm text-muted">
                            Loading your endpoints...
                          </td>
                        </tr>
                      ) : endpointsError ? (
                        <tr>
                          <td colSpan={4} className="p-5"><Notice title="Load failed" message={endpointsError} />
                          </td>
                        </tr>
                      ) : endpoints.length === 0 ? (
                        <tr>
                          <td colSpan={4} className="px-5 py-8 text-center text-sm text-muted">
                            No endpoints registered yet. Add your first endpoint to get started.
                          </td>
                        </tr>
                      ) : (
                        endpoints.map((endpoint) => (
                          <tr key={endpoint._id} className="hover:bg-soft">
                            <td className="px-5 py-4">
                              <p className="font-medium text-ink">{endpoint.name}</p>
                              <p className="mt-1 max-w-xs truncate text-xs text-muted">
                                {endpoint.url}
                              </p>
                            </td>

                            <td className="px-5 py-4 text-ink">
                              {endpoint.method}
                            </td>

                            <td className="px-5 py-4 text-ink">
                              Every {endpoint.interval} seconds
                            </td>

                            <td className="px-5 py-4">
                              <span className={` px-2.5 py-1 text-xs font-medium ${endpoint.isActive
                                  ? 'bg-ok/10 text-ok'
                                  : 'bg-soft text-ink'
                                }`}>
                                {endpoint.isActive ? 'Active' : 'Paused'}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCheckNow(endpoint)}
                                disabled={checkingEndpointId === endpoint._id}
                                className="ml-3 border border-accent/30 px-3 py-1.5 text-xs font-medium text-accent hover:bg-accent/10 disabled:cursor-not-allowed disabled:opacity-50"
                              >
                                {checkingEndpointId === endpoint._id ? 'Checking...' : 'Check Now'}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleEndpoint(endpoint)}
                                className="ml-2 border border-line px-3 py-1.5 text-xs text-ink hover:bg-soft"
                              >
                                {endpoint.isActive ? 'Pause' : 'Resume'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setPendingDelete(endpoint)}
                                className="ml-2 border border-bad/30 px-3 py-1.5 text-xs text-bad hover:bg-bad/10"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className=" border border-line bg-panel">
                <div className="flex items-center justify-between border-b border-line p-5">
                  <div>
                    <h3 className="font-semibold text-ink">Recent incidents</h3>
                    <p className="mt-1 text-xs text-muted">
                      Latest detected service issues
                    </p>
                  </div>

                  <button onClick={() => { setActivePage("Incidents"); setIncidentFilter("All") }} className="text-sm text-accent hover:text-accent">
                    View all →
                  </button>
                </div>
                <div className="divide-y divide-line">
                  {incidents.length === 0 ? (
                    <p className="p-5 text-sm text-muted">No incidents recorded yet. Your endpoints are being monitored.</p>
                  ) : (
                    incidents.map((incident) => {
                      const resolved = incident.status === 'resolved'
                      const incidentTitle = incident.latestError || (
                        incident.latestStatusCode
                          ? `HTTP ${incident.latestStatusCode}`
                          : 'Monitoring check failed'
                      )
                      const incidentTime = new Date(
                        incident.updatedAt || incident.startedAt
                      ).toLocaleString()

                      return (
                        <div key={incident._id} className="flex flex-wrap items-center justify-between gap-3 p-5">
                          <div className="flex items-start gap-3">
                            {resolved
                              ? <CheckCircle2 size={19} className="mt-0.5 text-ok" />
                              : <XCircle size={19} className="mt-0.5 text-warn" />
                            }

                            <div>
                              <p className="text-sm font-medium text-ink">{incidentTitle}</p>
                              <p className="mt-1 text-xs text-muted">
                                {incident.endpoint?.name || 'Unknown endpoint'} · {incidentTime} · {incident.failureCount} failures
                              </p>
                            </div>
                          </div>

                          <StatusBadge status={resolved ? 'Resolved' : 'Investigating'} />
                        </div>
                      )
                    })
                  )}
                </div>
              </section>

            </>
          ) : activePage === 'Incidents' ? (
            <section className="space-y-6">
              <div>
                <h3 className="text-2xl font-semibold text-ink">Incident management</h3>
                <p className="mt-1 text-sm text-muted">
                  Review API failures and track resolved incidents from your monitoring history.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <MetricCard
                  title="Total incidents"
                  value={String(incidents.length)}
                  change="Recorded incidents"
                  icon={TriangleAlert}
                  positive
                />
                <MetricCard
                  title="Open incidents"
                  value={String(incidents.filter((item) => item.status === 'open').length)}
                  change="Require attention"
                  icon={XCircle}
                  positive={incidents.every((item) => item.status !== 'open')}
                />
                <MetricCard
                  title="Resolved incidents"
                  value={String(incidents.filter((item) => item.status === 'resolved').length)}
                  change="Successfully recovered"
                  icon={CheckCircle2}
                  positive
                />
              </div>

              <div className="tech overflow-hidden border border-line bg-panel">
                <div className="flex flex-col gap-4 border-b border-line p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-semibold text-ink">Incident history</h3>
                    <p className="mt-1 text-xs text-muted">Latest incidents from your database</p>
                  </div>
                  <div className="flex gap-2">
                    {['All', 'Open', 'Resolved'].map((filter) => (
                      <button
                        key={filter}
                        onClick={() => setIncidentFilter(filter)}
                        className={` px-3 py-2 text-xs font-medium transition ${incidentFilter === filter
                            ? 'bg-accent/15 text-accent'
                            : 'bg-soft text-muted hover:text-ink'
                          }`}
                      >
                        {filter}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="divide-y divide-line">
                  {historyLoading ? (
                    <p className="p-8 text-center text-sm text-muted">Loading incidents...</p>
                  ) : incidents.filter((incident) =>
                    incidentFilter === 'All' ||
                    incident.status === incidentFilter.toLowerCase()
                  ).length === 0 ? (
                    <div className="p-10 text-center">
                      <CheckCircle2 size={30} className="mx-auto text-ok" />
                      <p className="mt-3 font-medium text-ink">No incidents found</p>
                      <p className="mt-1 text-sm text-muted">
                        {incidentFilter === 'All'
                          ? 'Your monitoring history has no recorded incidents yet.'
                          : `There are no ${incidentFilter.toLowerCase()} incidents.`}
                      </p>
                    </div>
                  ) : (
                    incidents
                      .filter((incident) =>
                        incidentFilter === 'All' ||
                        incident.status === incidentFilter.toLowerCase()
                      )
                      .map((incident) => {
                        const resolved = incident.status === 'resolved'
                        const dateText = (value) => value
                          ? new Date(value).toLocaleString()
                          : 'Not available'

                        return (
                          <div key={incident._id} className="space-y-3 p-5">
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <div className="flex items-start gap-3">
                                {resolved
                                  ? <CheckCircle2 size={20} className="mt-0.5 text-ok" />
                                  : <TriangleAlert size={20} className="mt-0.5 text-warn" />}
                                <div>
                                  <h4 className="font-medium text-ink">
                                    {incident.latestError || (
                                      incident.latestStatusCode
                                        ? `HTTP ${incident.latestStatusCode}`
                                        : 'API check failed'
                                    )}
                                  </h4>
                                  <p className="mt-1 text-sm text-muted">
                                    {incident.endpoint?.name || 'Unknown endpoint'}
                                  </p>
                                </div>
                              </div>
                              <StatusBadge status={resolved ? 'Resolved' : 'Investigating'} />
                            </div>

                            <div className="grid gap-3 text-xs sm:grid-cols-3">
                              <div>
                                <p className="text-muted">Failures</p>
                                <p className="mt-1 font-medium text-ink">{incident.failureCount}</p>
                              </div>
                              <div>
                                <p className="text-muted">Started</p>
                                <p className="mt-1 text-ink">{dateText(incident.startedAt)}</p>
                              </div>
                              <div>
                                <p className="text-muted">Last failure</p>
                                <p className="mt-1 text-ink">{dateText(incident.lastFailureAt)}</p>
                              </div>
                            </div>

                            {resolved && incident.resolvedAt && (
                              <p className="text-xs text-ok">
                                Resolved: {dateText(incident.resolvedAt)}
                              </p>
                            )}
                            {incident.latestStatusCode && (
                              <p className="text-xs text-muted">
                                Latest HTTP status: {incident.latestStatusCode}
                              </p>
                            )}
                          </div>
                        )
                      })
                  )}
                </div>
              </div>
            </section>
          ) : activePage === 'Analytics' ? (
            <section className="space-y-6">
              <div>
                <h3 className="text-2xl font-semibold text-ink">Performance analytics</h3>
                <p className="mt-1 text-sm text-muted">
                  Response-time percentiles and reliability metrics from recorded monitoring checks.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-2 text-xs text-muted">Time range:</span>
                {[
                  { value: '24h', label: 'Last 24 hours' },
                  { value: '7d', label: 'Last 7 days' },
                  { value: '30d', label: 'Last 30 days' },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setAnalyticsRange(option.value)}
                    className={` border px-3 py-2 text-sm transition ${analyticsRange === option.value
                        ? 'border-accent bg-accent/10 text-accent'
                        : 'border-line text-muted hover:bg-soft'
                      }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              {historyLoading ? (
                <p className=" border border-line bg-panel p-8 text-center text-sm text-muted">
                  Loading analytics...
                </p>
              ) : (
                <>
                  <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <MetricCard title="P50 latency" value={analyticsP50ResponseTime === null ? '—' : `${analyticsP50ResponseTime} ms`} change="Median successful response" icon={Activity} positive />
                    <MetricCard title="P95 latency" value={analyticsP95ResponseTime === null ? '—' : `${analyticsP95ResponseTime} ms`} change="95th percentile" icon={Zap} positive />
                    <MetricCard title="P99 latency" value={analyticsP99ResponseTime === null ? '—' : `${analyticsP99ResponseTime} ms`} change="99th percentile" icon={Clock3} positive />
                    <MetricCard title="Maximum latency" value={analyticsMaximumResponseTime === null ? '—' : `${analyticsMaximumResponseTime} ms`} change="Slowest successful check" icon={ArrowUpRight} positive />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-3">
                    <MetricCard
                      title="Average response"
                      value={analyticsAverageResponseTime === null ? '—' : `${analyticsAverageResponseTime} ms`}
                      change="Selected date range"
                      icon={Activity}
                      positive
                    />
                    <MetricCard
                      title="Successful checks"
                      value={String(analyticsSuccessfulCount)}
                      change={`${analyticsResults.length} total recorded checks`}
                      icon={CheckCircle2}
                      positive
                    />
                    <MetricCard
                      title="Failed checks"
                      value={String(analyticsFailedCount)}
                      change="Selected date range"
                      icon={XCircle}
                      positive={analyticsFailedCount === 0}
                    />
                  </div>

                  <div className=" border border-line bg-panel p-5">
                    <h3 className="font-semibold text-ink">Response-time trend</h3>
                    <p className="mt-1 text-xs text-muted">Recorded response times across monitored endpoints</p>
                    <div className="mt-6 h-72 w-full">
                      {analyticsResponseData.length ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={analyticsResponseData}>
                            <defs>
                              <linearGradient id="analyticsResponseGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="var(--color-accent)" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="var(--color-accent)" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid stroke="var(--color-line)" strokeDasharray="4 4" vertical={false} />
                            <XAxis dataKey="time" stroke="var(--color-muted)" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                            <YAxis stroke="var(--color-muted)" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} unit=" ms" />
                            <Tooltip contentStyle={{ background: 'var(--color-panel)', border: '1px solid var(--color-line)', borderRadius: 0, color: 'var(--color-ink)' }} />
                            <Area type="monotone" dataKey="response" stroke="var(--color-accent)" strokeWidth={2} fill="url(#analyticsResponseGradient)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-muted">
                          No monitoring history available yet.
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="tech overflow-hidden border border-line bg-panel">
                    <div className="border-b border-line p-5">
                      <h3 className="font-semibold text-ink">Endpoint performance</h3>
                      <p className="mt-1 text-xs text-muted">Reliability and latency by monitored endpoint</p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[700px] text-left text-sm">
                        <thead className="bg-soft text-xs uppercase text-muted">
                          <tr>
                            <th className="px-5 py-4 font-medium">Endpoint</th>
                            <th className="px-5 py-4 font-medium">Checks</th>
                            <th className="px-5 py-4 font-medium">Success rate</th>
                            <th className="px-5 py-4 font-medium">Avg. latency</th>
                            <th className="px-5 py-4 font-medium">P95 latency</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {analyticsEndpointPerformance.length ? analyticsEndpointPerformance.map((endpoint) => (
                            <tr key={endpoint._id}>
                              <td className="px-5 py-4">
                                <p className="font-medium text-ink">{endpoint.name}</p>
                                <p className="mt-1 max-w-xs truncate text-xs text-muted">{endpoint.url}</p>
                              </td>
                              <td className="px-5 py-4 text-ink">{endpoint.totalChecks}</td>
                              <td className="px-5 py-4">
                                <span className={endpoint.successRate !== null && endpoint.successRate >= 95 ? 'text-ok' : 'text-warn'}>
                                  {endpoint.successRate === null ? '—' : `${endpoint.successRate}%`}
                                </span>
                              </td>
                              <td className="px-5 py-4 text-ink">
                                {endpoint.averageResponseTime === null ? '—' : `${endpoint.averageResponseTime} ms`}
                              </td>
                              <td className="px-5 py-4 text-ink">
                                {endpoint.p95ResponseTime === null ? '—' : `${endpoint.p95ResponseTime} ms`}
                              </td>
                            </tr>
                          )) : (
                            <tr>
                              <td colSpan={5} className="px-5 py-8 text-center text-muted">
                                No endpoints registered yet.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </section>
          ) : activePage === 'Endpoints' ? (
            <section className="space-y-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-2xl font-semibold text-ink">Endpoint management</h3>
                  <p className="mt-1 text-sm text-muted">
                    Register, monitor, pause, and manage your APIs.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEndpointModalOpen(true)
                    setEndpointFormError('')
                  }}
                  className="flex items-center justify-center gap-2 bg-accent px-4 py-2.5 text-sm font-medium text-on-accent hover:brightness-110"
                >
                  <Plus size={16} /> Add endpoint
                </button>
              </div>

              <div className="grid gap-4 sm:grid-cols-3">
                <MetricCard
                  title="Total endpoints"
                  value={String(endpoints.length)}
                  change="Registered APIs"
                  icon={Server}
                  positive
                />
                <MetricCard
                  title="Active endpoints"
                  value={String(endpoints.filter((item) => item.isActive).length)}
                  change="Currently scheduled"
                  icon={CheckCircle2}
                  positive
                />
                <MetricCard
                  title="Paused endpoints"
                  value={String(endpoints.filter((item) => !item.isActive).length)}
                  change="Monitoring paused"
                  icon={Clock3}
                  positive
                />
              </div>

              <div className="tech overflow-hidden border border-line bg-panel">
                <div className="border-b border-line p-5">
                  <h3 className="font-semibold text-ink">All monitored endpoints</h3>
                  <p className="mt-1 text-xs text-muted">
                    Endpoint configuration and monitoring controls
                  </p>
                </div>

                {endpointsLoading ? (
                  <p className="p-8 text-center text-sm text-muted">Loading endpoints...</p>
                ) : endpointsError ? (
                  <div className="p-5"><Notice title="Load failed" message={endpointsError} /></div>
                ) : endpoints.length === 0 ? (
                  <div className="p-10 text-center">
                    <Server size={30} className="mx-auto text-muted" />
                    <p className="mt-3 font-medium text-ink">No endpoints registered</p>
                    <p className="mt-1 text-sm text-muted">
                      Add your first API endpoint to start monitoring.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-line">
                    {endpoints.map((endpoint) => (
                      <div key={endpoint._id} className="space-y-4 p-5 hover:bg-soft">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-semibold text-ink">{endpoint.name}</h4>
                              <span className={` px-2.5 py-1 text-xs font-medium ${endpoint.isActive
                                  ? 'bg-ok/10 text-ok'
                                  : 'bg-soft text-ink'
                                }`}>
                                {endpoint.isActive ? 'Active' : 'Paused'}
                              </span>
                            </div>
                            <p className="mt-2 break-all text-sm text-muted">{endpoint.url}</p>
                          </div>
                          <span className="w-fit bg-soft px-2.5 py-1 text-xs font-medium text-ink">
                            {endpoint.method}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="text-xs text-muted">
                            Check interval: Every {endpoint.interval} seconds
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handleCheckNow(endpoint)}
                              disabled={checkingEndpointId === endpoint._id}
                              className=" border border-accent/30 px-3 py-2 text-xs font-medium text-accent hover:bg-accent/10 disabled:opacity-50"
                            >
                              {checkingEndpointId === endpoint._id ? 'Checking...' : 'Check Now'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleEndpoint(endpoint)}
                              className=" border border-line px-3 py-2 text-xs text-ink hover:bg-soft"
                            >
                              {endpoint.isActive ? 'Pause' : 'Resume'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDelete(endpoint)}
                              className=" border border-bad/30 px-3 py-2 text-xs text-bad hover:bg-bad/10"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          ) : (
            <section className=" border border-line bg-panel p-8">
              <h3 className="text-xl font-semibold text-ink">{activePage}</h3>
              <p className="mt-2 text-sm text-muted">
                This workspace section is coming soon.
              </p>
              <button
                onClick={() => setActivePage('Overview')}
                className="mt-5 bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:brightness-110"
              >
                Back to Overview
              </button>
            </section>
          )}

          {checkError && (
            <div className="fixed bottom-4 right-4 z-50 w-[calc(100%-2rem)] max-w-sm">
              <Notice title="Request failed" message={checkError} onClose={() => setCheckError('')} />
            </div>
          )}

          {pendingDelete && (
            <ConfirmDialog
              name={pendingDelete.name}
              onCancel={() => setPendingDelete(null)}
              onConfirm={() => handleDeleteEndpoint(pendingDelete)}
            />
          )}

          {endpointModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
              <div role="dialog" aria-modal="true" aria-label="Add endpoint" className="tech flex max-h-[80vh] w-full max-w-md flex-col border border-line bg-panel shadow-2xl">
                <div className="flex shrink-0 items-center justify-between border-b border-line px-5 py-4">
                  <div>
                    <h2 className="text-xl font-semibold text-ink">Add endpoint</h2>
                    <p className="mt-1 text-sm text-muted">Register an API to your monitoring workspace.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEndpointModalOpen(false)}
                    className=" p-2 text-muted hover:bg-soft hover:text-ink"
                    aria-label="Close form"
                  >
                    <XCircle size={20} />
                  </button>
                </div>

                <form onSubmit={handleCreateEndpoint} onInvalidCapture={showInvalid(setEndpointFormError)} onChange={() => setEndpointFormError('')} className="[&_:user-invalid]:border-bad flex min-h-0 flex-1 flex-col">
                  <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
                    <div>
                      <label className="mb-2 block text-sm text-ink">Endpoint name</label>
                      <input
                        required
                        data-label="Endpoint name"
                        minLength={2}
                        maxLength={100}
                        value={endpointForm.name}
                        onChange={(event) => setEndpointForm({ ...endpointForm, name: event.target.value })}
                        placeholder="Production API"
                        className="w-full border border-line bg-field px-4 py-3 text-sm text-ink outline-none focus:border-accent"
                      />
                    </div>

                    <div>
                      <label className="mb-2 block text-sm text-ink">API URL</label>
                      <input
                        required
                        data-label="API URL"
                        type="url"
                        value={endpointForm.url}
                        onChange={(event) => setEndpointForm({ ...endpointForm, url: event.target.value })}
                        placeholder="https://api.example.com/health"
                        className="w-full border border-line bg-field px-4 py-3 text-sm text-ink outline-none focus:border-accent"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="mb-2 block text-sm text-ink">HTTP method</label>
                        <select
                          value={endpointForm.method}
                          onChange={(event) => setEndpointForm({ ...endpointForm, method: event.target.value })}
                          className="w-full border border-line bg-field px-3 py-3 text-sm text-ink outline-none focus:border-accent"
                        >
                          {['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'].map((method) => (
                            <option key={method} value={method}>{method}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="mb-2 block text-sm text-ink">Interval (seconds)</label>
                        <input
                          required
                          type="number"
                          data-label="Interval"
                        min="30"
                          max="86400"
                          value={endpointForm.interval}
                          onChange={(event) => setEndpointForm({ ...endpointForm, interval: event.target.value })}
                          className="w-full border border-line bg-field px-3 py-3 text-sm text-ink outline-none focus:border-accent"
                        />
                      </div>
                    </div>

                    <div className="space-y-3 border border-line bg-soft p-4">
                      <div>
                        <h3 className="text-sm font-semibold text-ink">Synthetic API Tests</h3>
                        <p className="mt-1 text-xs text-muted">Optional response validation rules.</p>
                      </div>
                      <div>
                        <label className="mb-2 block text-sm text-ink">Expected HTTP status code</label>
                        <input
                          type="number"
                          data-label="Status code"
                        min="100"
                          max="599"
                          value={endpointForm.expectedStatusCode}
                          onChange={(event) => setEndpointForm({ ...endpointForm, expectedStatusCode: event.target.value })}
                          placeholder="200 (leave empty for any 2xx)"
                          className="w-full border border-line bg-panel px-3 py-2.5 text-sm text-ink outline-none focus:border-accent"
                        />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm text-ink">JSON field path</label>
                        <input
                          value={endpointForm.jsonAssertionPath}
                          onChange={(event) => setEndpointForm({ ...endpointForm, jsonAssertionPath: event.target.value })}
                          placeholder="data.status"
                          className="w-full border border-line bg-panel px-3 py-2.5 text-sm text-ink outline-none focus:border-accent"
                        />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm text-ink">Expected JSON value</label>
                        <input
                          value={endpointForm.jsonAssertionValue}
                          onChange={(event) => setEndpointForm({ ...endpointForm, jsonAssertionValue: event.target.value })}
                          placeholder='"healthy" or 200 or true'
                          className="w-full border border-line bg-panel px-3 py-2.5 text-sm text-ink outline-none focus:border-accent"
                        />
                        <p className="mt-1 text-xs text-muted">Enter a valid JSON value. Example: "healthy", 200, true.</p>
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-sm text-ink">
                      <input
                        type="checkbox"
                        checked={endpointForm.isActive}
                        onChange={(event) => setEndpointForm({ ...endpointForm, isActive: event.target.checked })}
                        className="accent-accent"
                      />
                      Activate this endpoint
                    </label>

                    {endpointFormError && (
                      <Notice title="Validation error" message={endpointFormError} />
                    )}

                  </div>

                  <div className="flex shrink-0 justify-end gap-3 border-t border-line px-5 py-3">
                    <button
                      type="button"
                      onClick={() => setEndpointModalOpen(false)}
                      className=" border border-line px-4 py-2.5 text-sm text-ink hover:bg-soft"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={endpointFormLoading}
                      className=" bg-accent px-4 py-2.5 text-sm font-semibold text-on-accent hover:brightness-110 disabled:opacity-60"
                    >
                      {endpointFormLoading ? 'Saving...' : 'Add endpoint'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          <footer className="flex flex-wrap items-center justify-between gap-2 pb-4 text-xs text-muted">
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