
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
import { io } from 'socket.io-client'
import api, { API_URL } from './api'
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

  // Real endpoint records loaded from the backend.
  const [endpoints, setEndpoints] = useState([])
  const [endpointsLoading, setEndpointsLoading] = useState(false)
  const [endpointsError, setEndpointsError] = useState('')
  const [checkingEndpointId, setCheckingEndpointId] = useState(null)
  const [checkError, setCheckError] = useState('')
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
    if (!window.confirm(`Delete "${endpoint.name}"? This cannot be undone.`)) {
      return
    }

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
            {navigation.map((item) => {
              const Icon = item.icon

              return (
                <button
                  key={item.name}
                  onClick={() => setActivePage(item.name)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm transition ${
                    activePage === item.name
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
            <p className="text-xs text-slate-500">Workspace / {activePage}</p>
            <h2 className="mt-1 text-lg font-semibold text-white">{activePage}</h2>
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

            <div className="relative">
              <button
                onClick={() => setNotificationPanelOpen((open) => !open)}
                aria-label="Toggle notifications"
                className="relative rounded-lg border border-slate-700 p-2 text-slate-400 hover:bg-slate-800"
              >
                <Bell size={18} />
                {unreadNotifications > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-semibold text-white">
                    {unreadNotifications > 99 ? '99+' : unreadNotifications}
                  </span>
                )}
              </button>

              {notificationPanelOpen && (
                <div className="absolute right-0 z-50 mt-3 w-80 max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-slate-700 bg-slate-900 shadow-2xl sm:w-96">
                  <div className="flex items-center justify-between border-b border-slate-800 px-4 py-3">
                    <h3 className="font-semibold text-white">Notifications</h3>
                    <button
                      onClick={async () => {
                        try {
                          await api.delete('/endpoints/notifications')
                          setNotifications([])
                        } catch (error) {
                          console.error('Unable to clear notifications:', error.message)
                        }
                      }}
                      className="text-xs text-blue-400 hover:text-blue-300"
                    >
                      Clear all
                    </button>
                  </div>

                  <div className="max-h-96 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <p className="px-4 py-8 text-center text-sm text-slate-500">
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
                          className={`flex gap-3 border-b border-slate-800 px-4 py-3 cursor-pointer ${
                            notification.isRead ? '' : 'bg-slate-800/40'
                          }`}
                        >
                          {notification.isSuccess ? (
                            <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-400" />
                          ) : (
                            <TriangleAlert size={18} className="mt-0.5 shrink-0 text-rose-400" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium text-white">
                              {notification.endpoint?.name || notification.endpointName || 'Endpoint'}
                            </p>
                            <p className={`mt-1 text-xs ${
                              notification.isSuccess ? 'text-emerald-400' : 'text-rose-400'
                            }`}>
                              {notification.message}
                            </p>
                            {Number.isFinite(notification.responseTime) && (
                              <p className="mt-1 text-xs text-slate-500">
                                Response: {notification.responseTime} ms
                              </p>
                            )}
                            <p className="mt-1 text-xs text-slate-500">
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
              className="flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white hover:bg-blue-500"
            >
              <Plus size={16} />
              <span className="hidden sm:inline">Add endpoint</span>
            </button>
          </div>
        </header>

        <div className="space-y-7 p-5 sm:p-8">

          {activePage === 'Overview' ? (
          <>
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
              Database-backed data
              <span className="text-slate-600">•</span>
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

            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5 xl:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-white">Response time</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Response times from recent recorded checks
                  </p>
                </div>

                <span className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300">
                  Recent checks <ChevronDown size={13} className="ml-2 inline" />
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
                {!historyLoading && responseData.length === 0 && (
                  <p className="mt-2 text-center text-xs text-slate-500">
                    No monitoring history yet. Run a check to see response times here.
                  </p>
                )}
                {historyLoading && (
                  <p className="mt-2 text-center text-xs text-slate-500">
                    Loading monitoring history...
                  </p>
                )}
              </div>
              <div className="mt-5 border-t border-slate-800 pt-4">
                <h4 className="mb-3 text-sm font-semibold text-white">Recent Synthetic Test Results</h4>
                <div className="space-y-3">
                  {monitoringResults.filter((result) => result.assertionResults?.length).slice(-5).reverse().map((result) => (
                    <div key={result._id || `${result.endpoint}-${result.checkedAt}`} className="rounded-lg border border-slate-800 bg-slate-950/50 p-3">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-300">{result.endpointName || 'API endpoint'}</span>
                        <span className={`text-xs font-medium ${result.isSuccess ? 'text-emerald-400' : 'text-rose-400'}`}>
                          {result.isSuccess ? 'Passed' : 'Failed'}
                        </span>
                      </div>
                      {result.assertionResults.map((assertion, index) => (
                        <div key={`${assertion.path}-${index}`} className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-slate-400">{assertion.path} = {JSON.stringify(assertion.expectedValue)}</span>
                          <span className={assertion.passed ? 'text-emerald-400' : 'text-rose-400'}>
                            {assertion.passed ? '✓ Match' : `✕ Actual: ${JSON.stringify(assertion.actualValue)}`}
                          </span>
                        </div>
                      ))}
                    </div>
                  ))}
                  {!monitoringResults.some((result) => result.assertionResults?.length) && (
                    <p className="text-xs text-slate-500">No synthetic assertion results yet. Run a check on an endpoint with JSON assertions.</p>
                  )}
                </div>
              </div>

              <div className="mt-5 border-t border-slate-800 pt-4">
                <div className="mb-3 flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-white">Performance Anomalies</h4>
                  <span className="rounded-full bg-amber-500/10 px-2 py-1 text-xs text-amber-400">
                    {monitoringResults.filter((result) => result.anomalyDetected).length} detected
                  </span>
                </div>

                <div className="space-y-3">
                  {monitoringResults
                    .filter((result) => result.anomalyDetected)
                    .slice(-5)
                    .reverse()
                    .map((result) => (
                      <div key={result._id || `${result.endpoint}-${result.checkedAt}`} className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-sm font-medium text-white">
                            {result.endpointName || 'API endpoint'}
                          </span>
                          <span className="text-xs font-semibold text-amber-400">Performance anomaly</span>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-3">
                          <div>
                            <p className="text-xs text-slate-500">Response time</p>
                            <p className="mt-1 text-sm font-semibold text-white">{result.responseTime} ms</p>
                          </div>
                          <div>
                            <p className="text-xs text-slate-500">Historical baseline</p>
                            <p className="mt-1 text-sm font-semibold text-white">
                              {result.baselineResponseTime ?? '—'}{result.baselineResponseTime != null ? ' ms' : ''}
                            </p>
                          </div>
                        </div>
                        <p className="mt-2 text-xs text-amber-300">{result.anomalyReason || 'Unusual response time detected.'}</p>
                        <p className="mt-2 text-xs text-slate-500">
                          {new Date(result.checkedAt).toLocaleString()}
                        </p>
                      </div>
                    ))}

                  {!monitoringResults.some((result) => result.anomalyDetected) && (
                    <p className="text-xs text-slate-500">
                      No performance anomalies detected. Anomalies will appear after sufficient monitoring history is available.
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
              <h3 className="font-semibold text-white">System health</h3>
              <p className="mt-1 text-xs text-slate-500">
                Current monitoring summary
              </p>

              <div className="mt-8 flex flex-col items-center">
                <div
                  className="flex h-40 w-40 items-center justify-center rounded-full p-3"
                  style={{
                    background: `conic-gradient(#34d399 ${systemHealthPercentage}%, rgba(52,211,153,0.15) 0)`,
                  }}
                >
                  <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-slate-900">
                    <p className="text-3xl font-bold text-white">
                      {checkedEndpointCount ? `${systemHealthPercentage}%` : '—'}
                    </p>
                    <p className="text-xs text-slate-500">Operational</p>
                  </div>
                </div>
              </div>

              <div className="mt-8 space-y-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Operational</span>
                  <span className="text-emerald-400">{operationalEndpoints.length} endpoints</span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Degraded</span>
                  <span className="text-amber-400">{degradedEndpoints.length} endpoints</span>
                </div>

                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">Awaiting first check</span>
                  <span className="text-white">{uncheckedEndpoints} endpoints</span>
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

              <button onClick={() => setActivePage("Endpoints")} className="text-sm font-medium text-blue-400 hover:text-blue-300">
                View all endpoints →
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left text-sm">
                <thead className="bg-slate-950/40 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-5 py-4 font-medium">Endpoint</th>
                    <th className="px-5 py-4 font-medium">Method</th>
                    <th className="px-5 py-4 font-medium">Check interval</th>
                    <th className="px-5 py-4 font-medium">Status</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-slate-800">
                  {endpointsLoading ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-sm text-slate-400">
                        Loading your endpoints...
                      </td>
                    </tr>
                  ) : endpointsError ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-sm text-rose-400">
                        {endpointsError}
                      </td>
                    </tr>
                  ) : endpoints.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-8 text-center text-sm text-slate-400">
                        No endpoints registered yet. Add your first endpoint to get started.
                      </td>
                    </tr>
                  ) : (
                    endpoints.map((endpoint) => (
                      <tr key={endpoint._id} className="hover:bg-slate-800/40">
                        <td className="px-5 py-4">
                          <p className="font-medium text-white">{endpoint.name}</p>
                          <p className="mt-1 max-w-xs truncate text-xs text-slate-500">
                            {endpoint.url}
                          </p>
                        </td>

                        <td className="px-5 py-4 text-slate-300">
                          {endpoint.method}
                        </td>

                        <td className="px-5 py-4 text-slate-300">
                          Every {endpoint.interval} seconds
                        </td>

                        <td className="px-5 py-4">
                          <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                            endpoint.isActive
                              ? 'bg-emerald-400/10 text-emerald-400'
                              : 'bg-slate-700 text-slate-300'
                          }`}>
                            {endpoint.isActive ? 'Active' : 'Paused'}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCheckNow(endpoint)}
                            disabled={checkingEndpointId === endpoint._id}
                            className="ml-3 rounded-md border border-blue-500/30 px-3 py-1.5 text-xs font-medium text-blue-400 hover:bg-blue-500/10 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {checkingEndpointId === endpoint._id ? 'Checking...' : 'Check Now'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleEndpoint(endpoint)}
                            className="ml-2 rounded-md border border-slate-600 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-700"
                          >
                            {endpoint.isActive ? 'Pause' : 'Resume'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteEndpoint(endpoint)}
                            className="ml-2 rounded-md border border-rose-500/30 px-3 py-1.5 text-xs text-rose-400 hover:bg-rose-500/10"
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

          <section className="rounded-xl border border-slate-800 bg-slate-900/70">
            <div className="flex items-center justify-between border-b border-slate-800 p-5">
              <div>
                <h3 className="font-semibold text-white">Recent incidents</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Latest detected service issues
                </p>
              </div>

              <button onClick={() => { setActivePage("Incidents"); setIncidentFilter("All") }} className="text-sm text-blue-400 hover:text-blue-300">
                View all →
              </button>
            </div>

            {checkError && (
              <p className="px-5 py-3 text-sm text-rose-400">{checkError}</p>
            )}
            <div className="divide-y divide-slate-800">
              {incidents.length === 0 ? (
                <p className="p-5 text-sm text-slate-500">No incidents recorded yet. Your endpoints are being monitored.</p>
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
                          ? <CheckCircle2 size={19} className="mt-0.5 text-emerald-400" />
                          : <XCircle size={19} className="mt-0.5 text-amber-400" />
                        }

                        <div>
                          <p className="text-sm font-medium text-white">{incidentTitle}</p>
                          <p className="mt-1 text-xs text-slate-500">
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
                <h3 className="text-2xl font-semibold text-white">Incident management</h3>
                <p className="mt-1 text-sm text-slate-400">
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

              <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0b1220]">
                <div className="flex flex-col gap-4 border-b border-slate-800 p-5 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-semibold text-white">Incident history</h3>
                    <p className="mt-1 text-xs text-slate-500">Latest incidents from your database</p>
                  </div>
                  <div className="flex gap-2">
                    {['All', 'Open', 'Resolved'].map((filter) => (
                      <button
                        key={filter}
                        onClick={() => setIncidentFilter(filter)}
                        className={`rounded-lg px-3 py-2 text-xs font-medium transition ${
                          incidentFilter === filter
                            ? 'bg-blue-500/15 text-blue-400'
                            : 'bg-slate-800 text-slate-400 hover:text-white'
                        }`}
                      >
                        {filter}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="divide-y divide-slate-800">
                  {historyLoading ? (
                    <p className="p-8 text-center text-sm text-slate-400">Loading incidents...</p>
                  ) : incidents.filter((incident) =>
                    incidentFilter === 'All' ||
                    incident.status === incidentFilter.toLowerCase()
                  ).length === 0 ? (
                    <div className="p-10 text-center">
                      <CheckCircle2 size={30} className="mx-auto text-emerald-400" />
                      <p className="mt-3 font-medium text-white">No incidents found</p>
                      <p className="mt-1 text-sm text-slate-500">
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
                                  ? <CheckCircle2 size={20} className="mt-0.5 text-emerald-400" />
                                  : <TriangleAlert size={20} className="mt-0.5 text-amber-400" />}
                                <div>
                                  <h4 className="font-medium text-white">
                                    {incident.latestError || (
                                      incident.latestStatusCode
                                        ? `HTTP ${incident.latestStatusCode}`
                                        : 'API check failed'
                                    )}
                                  </h4>
                                  <p className="mt-1 text-sm text-slate-400">
                                    {incident.endpoint?.name || 'Unknown endpoint'}
                                  </p>
                                </div>
                              </div>
                              <StatusBadge status={resolved ? 'Resolved' : 'Investigating'} />
                            </div>

                            <div className="grid gap-3 text-xs sm:grid-cols-3">
                              <div>
                                <p className="text-slate-500">Failures</p>
                                <p className="mt-1 font-medium text-white">{incident.failureCount}</p>
                              </div>
                              <div>
                                <p className="text-slate-500">Started</p>
                                <p className="mt-1 text-slate-300">{dateText(incident.startedAt)}</p>
                              </div>
                              <div>
                                <p className="text-slate-500">Last failure</p>
                                <p className="mt-1 text-slate-300">{dateText(incident.lastFailureAt)}</p>
                              </div>
                            </div>

                            {resolved && incident.resolvedAt && (
                              <p className="text-xs text-emerald-400">
                                Resolved: {dateText(incident.resolvedAt)}
                              </p>
                            )}
                            {incident.latestStatusCode && (
                              <p className="text-xs text-slate-500">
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
                <h3 className="text-2xl font-semibold text-white">Performance analytics</h3>
                <p className="mt-1 text-sm text-slate-400">
                  Response-time percentiles and reliability metrics from recorded monitoring checks.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-2 text-xs text-slate-500">Time range:</span>
                {[
                  { value: '24h', label: 'Last 24 hours' },
                  { value: '7d', label: 'Last 7 days' },
                  { value: '30d', label: 'Last 30 days' },
                ].map((option) => (
                  <button
                    key={option.value}
                    onClick={() => setAnalyticsRange(option.value)}
                    className={`rounded-lg border px-3 py-2 text-sm transition ${
                      analyticsRange === option.value
                        ? 'border-blue-500 bg-blue-500/10 text-blue-300'
                        : 'border-slate-700 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>

              {historyLoading ? (
                <p className="rounded-xl border border-slate-800 bg-slate-900/70 p-8 text-center text-sm text-slate-400">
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

                  <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-5">
                    <h3 className="font-semibold text-white">Response-time trend</h3>
                    <p className="mt-1 text-xs text-slate-500">Recorded response times across monitored endpoints</p>
                    <div className="mt-6 h-72 w-full">
                      {analyticsResponseData.length ? (
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={analyticsResponseData}>
                            <defs>
                              <linearGradient id="analyticsResponseGradient" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.3} />
                                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                              </linearGradient>
                            </defs>
                            <CartesianGrid stroke="#1e293b" strokeDasharray="4 4" vertical={false} />
                            <XAxis dataKey="time" stroke="#64748b" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} />
                            <YAxis stroke="#64748b" tickLine={false} axisLine={false} tick={{ fontSize: 11 }} unit=" ms" />
                            <Tooltip contentStyle={{ background: '#0f172a', border: '1px solid #334155', borderRadius: '8px', color: '#fff' }} />
                            <Area type="monotone" dataKey="response" stroke="#3b82f6" strokeWidth={2} fill="url(#analyticsResponseGradient)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      ) : (
                        <div className="flex h-full items-center justify-center text-sm text-slate-500">
                          No monitoring history available yet.
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70">
                    <div className="border-b border-slate-800 p-5">
                      <h3 className="font-semibold text-white">Endpoint performance</h3>
                      <p className="mt-1 text-xs text-slate-500">Reliability and latency by monitored endpoint</p>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[700px] text-left text-sm">
                        <thead className="bg-slate-950/40 text-xs uppercase text-slate-500">
                          <tr>
                            <th className="px-5 py-4 font-medium">Endpoint</th>
                            <th className="px-5 py-4 font-medium">Checks</th>
                            <th className="px-5 py-4 font-medium">Success rate</th>
                            <th className="px-5 py-4 font-medium">Avg. latency</th>
                            <th className="px-5 py-4 font-medium">P95 latency</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800">
                          {analyticsEndpointPerformance.length ? analyticsEndpointPerformance.map((endpoint) => (
                            <tr key={endpoint._id}>
                              <td className="px-5 py-4">
                                <p className="font-medium text-white">{endpoint.name}</p>
                                <p className="mt-1 max-w-xs truncate text-xs text-slate-500">{endpoint.url}</p>
                              </td>
                              <td className="px-5 py-4 text-slate-300">{endpoint.totalChecks}</td>
                              <td className="px-5 py-4">
                                <span className={endpoint.successRate !== null && endpoint.successRate >= 95 ? 'text-emerald-400' : 'text-amber-400'}>
                                  {endpoint.successRate === null ? '—' : `${endpoint.successRate}%`}
                                </span>
                              </td>
                              <td className="px-5 py-4 text-slate-300">
                                {endpoint.analyticsAverageResponseTime === null ? '—' : `${endpoint.analyticsAverageResponseTime} ms`}
                              </td>
                              <td className="px-5 py-4 text-slate-300">
                                {endpoint.analyticsP95ResponseTime === null ? '—' : `${endpoint.analyticsP95ResponseTime} ms`}
                              </td>
                            </tr>
                          )) : (
                            <tr>
                              <td colSpan={5} className="px-5 py-8 text-center text-slate-500">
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
                  <h3 className="text-2xl font-semibold text-white">Endpoint management</h3>
                  <p className="mt-1 text-sm text-slate-400">
                    Register, monitor, pause, and manage your APIs.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEndpointModalOpen(true)
                    setEndpointFormError('')
                  }}
                  className="flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-500"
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

              {checkError && (
                <p className="rounded-lg border border-rose-500/20 bg-rose-500/10 p-3 text-sm text-rose-300">
                  {checkError}
                </p>
              )}

              <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0b1220]">
                <div className="border-b border-slate-800 p-5">
                  <h3 className="font-semibold text-white">All monitored endpoints</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Endpoint configuration and monitoring controls
                  </p>
                </div>

                {endpointsLoading ? (
                  <p className="p-8 text-center text-sm text-slate-400">Loading endpoints...</p>
                ) : endpointsError ? (
                  <p className="p-8 text-center text-sm text-rose-400">{endpointsError}</p>
                ) : endpoints.length === 0 ? (
                  <div className="p-10 text-center">
                    <Server size={30} className="mx-auto text-slate-500" />
                    <p className="mt-3 font-medium text-white">No endpoints registered</p>
                    <p className="mt-1 text-sm text-slate-500">
                      Add your first API endpoint to start monitoring.
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-800">
                    {endpoints.map((endpoint) => (
                      <div key={endpoint._id} className="space-y-4 p-5 hover:bg-slate-800/20">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h4 className="font-semibold text-white">{endpoint.name}</h4>
                              <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                                endpoint.isActive
                                  ? 'bg-emerald-400/10 text-emerald-400'
                                  : 'bg-slate-700 text-slate-300'
                              }`}>
                                {endpoint.isActive ? 'Active' : 'Paused'}
                              </span>
                            </div>
                            <p className="mt-2 break-all text-sm text-slate-400">{endpoint.url}</p>
                          </div>
                          <span className="w-fit rounded-md bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-300">
                            {endpoint.method}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="text-xs text-slate-500">
                            Check interval: Every {endpoint.interval} seconds
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <button
                              type="button"
                              onClick={() => handleCheckNow(endpoint)}
                              disabled={checkingEndpointId === endpoint._id}
                              className="rounded-md border border-blue-500/30 px-3 py-2 text-xs font-medium text-blue-400 hover:bg-blue-500/10 disabled:opacity-50"
                            >
                              {checkingEndpointId === endpoint._id ? 'Checking...' : 'Check Now'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleEndpoint(endpoint)}
                              className="rounded-md border border-slate-600 px-3 py-2 text-xs text-slate-300 hover:bg-slate-700"
                            >
                              {endpoint.isActive ? 'Pause' : 'Resume'}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteEndpoint(endpoint)}
                              className="rounded-md border border-rose-500/30 px-3 py-2 text-xs text-rose-400 hover:bg-rose-500/10"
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
            <section className="rounded-xl border border-slate-800 bg-[#0b1220] p-8">
              <h3 className="text-xl font-semibold text-white">{activePage}</h3>
              <p className="mt-2 text-sm text-slate-400">
                This workspace section is coming soon.
              </p>
              <button
                onClick={() => setActivePage('Overview')}
                className="mt-5 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-500"
              >
                Back to Overview
              </button>
            </section>
          )}

          {endpointModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
              <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
                <div className="mb-5 flex items-center justify-between">
                  <div>
                    <h2 className="text-xl font-semibold text-white">Add endpoint</h2>
                    <p className="mt-1 text-sm text-slate-400">Register an API to your monitoring workspace.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setEndpointModalOpen(false)}
                    className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
                    aria-label="Close form"
                  >
                    <XCircle size={20} />
                  </button>
                </div>

                <form onSubmit={handleCreateEndpoint} className="space-y-4">
                  <div>
                    <label className="mb-2 block text-sm text-slate-300">Endpoint name</label>
                    <input
                      required
                      minLength={2}
                      maxLength={100}
                      value={endpointForm.name}
                      onChange={(event) => setEndpointForm({ ...endpointForm, name: event.target.value })}
                      placeholder="Production API"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
                    />
                  </div>

                  <div>
                    <label className="mb-2 block text-sm text-slate-300">API URL</label>
                    <input
                      required
                      type="url"
                      value={endpointForm.url}
                      onChange={(event) => setEndpointForm({ ...endpointForm, url: event.target.value })}
                      placeholder="https://api.example.com/health"
                      className="w-full rounded-lg border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-white outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="mb-2 block text-sm text-slate-300">HTTP method</label>
                      <select
                        value={endpointForm.method}
                        onChange={(event) => setEndpointForm({ ...endpointForm, method: event.target.value })}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-white outline-none focus:border-blue-500"
                      >
                        {['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE'].map((method) => (
                          <option key={method} value={method}>{method}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-2 block text-sm text-slate-300">Interval (seconds)</label>
                      <input
                        required
                        type="number"
                        min="30"
                        max="86400"
                        value={endpointForm.interval}
                        onChange={(event) => setEndpointForm({ ...endpointForm, interval: event.target.value })}
                        className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-3 text-sm text-white outline-none focus:border-blue-500"
                      />
                    </div>
                  </div>

                  <div className="space-y-3 rounded-xl border border-slate-700 bg-slate-950/50 p-4">
                    <div>
                      <h3 className="text-sm font-semibold text-white">Synthetic API Tests</h3>
                      <p className="mt-1 text-xs text-slate-400">Optional response validation rules.</p>
                    </div>
                    <div>
                      <label className="mb-2 block text-sm text-slate-300">Expected HTTP status code</label>
                      <input
                        type="number"
                        min="100"
                        max="599"
                        value={endpointForm.expectedStatusCode}
                        onChange={(event) => setEndpointForm({ ...endpointForm, expectedStatusCode: event.target.value })}
                        placeholder="200 (leave empty for any 2xx)"
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm text-slate-300">JSON field path</label>
                      <input
                        value={endpointForm.jsonAssertionPath}
                        onChange={(event) => setEndpointForm({ ...endpointForm, jsonAssertionPath: event.target.value })}
                        placeholder="data.status"
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="mb-2 block text-sm text-slate-300">Expected JSON value</label>
                      <input
                        value={endpointForm.jsonAssertionValue}
                        onChange={(event) => setEndpointForm({ ...endpointForm, jsonAssertionValue: event.target.value })}
                        placeholder='"healthy" or 200 or true'
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2.5 text-sm text-white outline-none focus:border-blue-500"
                      />
                      <p className="mt-1 text-xs text-slate-500">Enter a valid JSON value. Example: "healthy", 200, true.</p>
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-sm text-slate-300">
                    <input
                      type="checkbox"
                      checked={endpointForm.isActive}
                      onChange={(event) => setEndpointForm({ ...endpointForm, isActive: event.target.checked })}
                      className="accent-blue-500"
                    />
                    Activate this endpoint
                  </label>

                  {endpointFormError && (
                    <p role="alert" className="rounded-lg bg-rose-500/10 p-3 text-sm text-rose-300">
                      {endpointFormError}
                    </p>
                  )}

                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => setEndpointModalOpen(false)}
                      className="rounded-lg border border-slate-700 px-4 py-2.5 text-sm text-slate-300 hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={endpointFormLoading}
                      className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
                    >
                      {endpointFormLoading ? 'Saving...' : 'Add endpoint'}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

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
