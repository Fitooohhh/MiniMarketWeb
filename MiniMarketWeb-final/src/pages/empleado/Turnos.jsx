import { useState, useEffect } from 'react'
import { Calendar, Clock, Users, ArrowRight, AlertCircle } from 'lucide-react'
import toast from 'react-hot-toast'
import { turnosService } from '../../lib/turnosService'
import { useAuthStore } from '../../store/useAuthStore'
import Layout from '../../components/Layout'

export default function Turnos() {
  const [turnos, setTurnos] = useState([])
  const [solicitudesIntercambio, setSolicitudesIntercambio] = useState([])
  const [loading, setLoading] = useState(true)
  const [vistaMes, setVistaMes] = useState(new Date())
  const { profile } = useAuthStore()

  useEffect(() => {
    if (profile?.id_empleado) {
      cargarTurnos()
      cargarSolicitudesIntercambio()
    }
  }, [profile, vistaMes])

  const cargarTurnos = async () => {
    try {
      const idEmpleado = profile.id_empleado
      const primerDia = new Date(vistaMes.getFullYear(), vistaMes.getMonth(), 1)
      const ultimoDia = new Date(vistaMes.getFullYear(), vistaMes.getMonth() + 1, 0)
      
      const data = await turnosService.obtenerTurnosEmpleado(
        idEmpleado,
        primerDia.toISOString().split('T')[0],
        ultimoDia.toISOString().split('T')[0]
      )
      setTurnos(data)
    } catch (error) {
      toast.error('Error al cargar turnos')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const cargarSolicitudesIntercambio = async () => {
    try {
      const idEmpleado = profile.id_empleado
      const data = await turnosService.obtenerSolicitudesIntercambio(idEmpleado, 'solicitado')
      setSolicitudesIntercambio(data)
    } catch (error) {
      console.error('Error al cargar solicitudes de intercambio:', error)
    }
  }

  const handleSolicitarIntercambio = (idTurno) => {
    // Aquí iría la lógica para solicitar intercambio
    toast('Función de intercambio en desarrollo', { icon: 'ℹ️' })
  }

  const handleAceptarIntercambio = async (idIntercambio) => {
    try {
      await turnosService.aceptarIntercambio(idIntercambio)
      toast.success('Intercambio aceptado correctamente')
      cargarTurnos()
      cargarSolicitudesIntercambio()
    } catch (error) {
      toast.error('Error al aceptar intercambio')
      console.error(error)
    }
  }

  const handleRechazarIntercambio = async (idIntercambio) => {
    try {
      await turnosService.rechazarIntercambio(idIntercambio, 'No disponible')
      toast.success('Intercambio rechazado')
      cargarSolicitudesIntercambio()
    } catch (error) {
      toast.error('Error al rechazar intercambio')
      console.error(error)
    }
  }

  const getEstadoColor = (estado) => {
    switch (estado) {
      case 'programado': return 'bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300'
      case 'confirmado': return 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300'
      case 'cumplido': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
      case 'ausente': return 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300'
      case 'cancelado': return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
    }
  }

  const getEstadoIcon = (estado) => {
    switch (estado) {
      case 'programado': return <Calendar className="w-4 h-4" />
      case 'confirmado': return <Clock className="w-4 h-4" />
      case 'cumplido': return <Users className="w-4 h-4" />
      case 'ausente': return <AlertCircle className="w-4 h-4" />
      case 'cancelado': return <AlertCircle className="w-4 h-4" />
      default: return <Calendar className="w-4 h-4" />
    }
  }

  const agruparTurnosPorDia = () => {
    return turnos.reduce((acc, turno) => {
      const dia = turno.fecha
      if (!acc[dia]) {
        acc[dia] = []
      }
      acc[dia].push(turno)
      return acc
    }, {})
  }

  if (loading) {
    return (
      <Layout type="empleado">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        </div>
      </Layout>
    )
  }

  const turnosPorDia = agruparTurnosPorDia()
  const diasMes = Object.keys(turnosPorDia).sort()

  return (
    <Layout type="empleado">
      <div className="p-6 text-gray-900 dark:text-gray-100">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Mis Turnos</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">Gestiona tu horario y solicita intercambios</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setVistaMes(new Date(vistaMes.getFullYear(), vistaMes.getMonth() - 1))}
            className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <ArrowRight className="w-5 h-5 rotate-180" />
          </button>
          <span className="px-4 py-2 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-lg font-medium">
            {vistaMes.toLocaleDateString('es', { month: 'long', year: 'numeric' })}
          </span>
          <button
            onClick={() => setVistaMes(new Date(vistaMes.getFullYear(), vistaMes.getMonth() + 1))}
            className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Solicitudes de intercambio pendientes */}
      {solicitudesIntercambio.length > 0 && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-700 rounded-lg p-4 mb-6">
          <h3 className="text-lg font-medium text-yellow-900 dark:text-yellow-200 mb-3">Solicitudes de Intercambio</h3>
          <div className="space-y-3">
            {solicitudesIntercambio.map((solicitud) => (
              <div key={solicitud.id_intercambio} className="bg-white dark:bg-gray-800 rounded-lg p-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900 dark:text-white">
                      Intercambio para {new Date(solicitud.fecha_intercambio).toLocaleDateString()}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Solicitado por: {solicitud.empleado_solicita.nombre}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Turno: {solicitud.turno_original.tipo_turno.nombre} ({solicitud.turno_original.tipo_turno.hora_inicio} - {solicitud.turno_original.tipo_turno.hora_fin})
                    </p>
                    {solicitud.motivo && (
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Motivo: {solicitud.motivo}</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleAceptarIntercambio(solicitud.id_intercambio)}
                      className="px-3 py-1 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm"
                    >
                      Aceptar
                    </button>
                    <button
                      onClick={() => handleRechazarIntercambio(solicitud.id_intercambio)}
                      className="px-3 py-1 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm"
                    >
                      Rechazar
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Calendario de turnos */}
      <div className="space-y-4">
        {diasMes.length > 0 ? (
          diasMes.map((dia) => (
            <div key={dia} className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-4">
              <div className="flex items-center gap-2 mb-3">
                <Calendar className="w-5 h-5 text-gray-600 dark:text-gray-300" />
                <h3 className="font-medium text-gray-900 dark:text-white">
                  {new Date(dia).toLocaleDateString('es', { 
                    weekday: 'long', 
                    year: 'numeric', 
                    month: 'long', 
                    day: 'numeric' 
                  })}
                </h3>
              </div>
              
              <div className="space-y-2">
                {turnosPorDia[dia].map((turno) => (
                  <div key={turno.id_turno} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-2 h-2 rounded-full"
                        style={{ backgroundColor: turno.tipo_turno.color }}
                      ></div>
                      <div>
                        <p className="font-medium text-gray-900 dark:text-white">{turno.tipo_turno.nombre}</p>
                        <p className="text-sm text-gray-600 dark:text-gray-300">
                          {turno.tipo_turno.hora_inicio} - {turno.tipo_turno.hora_fin}
                        </p>
                        {turno.notas && (
                          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">Notas: {turno.notas}</p>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-3">
                      <span className={`inline-flex items-center gap-1 px-2 py-1 text-xs rounded-full ${getEstadoColor(turno.estado)}`}>
                        {getEstadoIcon(turno.estado)}
                        {turno.estado.charAt(0).toUpperCase() + turno.estado.slice(1)}
                      </span>
                      
                      {turno.estado === 'programado' && (
                        <button
                          onClick={() => handleSolicitarIntercambio(turno.id_turno)}
                          className="px-3 py-1 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          Solicitar Intercambio
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className="text-center py-12">
            <Calendar className="w-12 h-12 text-gray-400 dark:text-gray-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">No hay turnos programados</h3>
            <p className="text-gray-600 dark:text-gray-400">No tienes turnos asignados para este período</p>
          </div>
        )}
      </div>

      {/* Resumen del mes */}
      <div className="mt-6 bg-gray-50 dark:bg-gray-800 rounded-lg p-4">
        <h3 className="font-medium text-gray-900 dark:text-white mb-3">Resumen del Mes</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
          <div>
            <span className="text-gray-600 dark:text-gray-400">Total turnos:</span>
            <span className="ml-2 font-medium text-gray-900 dark:text-white">{turnos.length}</span>
          </div>
          <div>
            <span className="text-gray-600 dark:text-gray-400">Programados:</span>
            <span className="ml-2 font-medium text-blue-600">
              {turnos.filter(t => t.estado === 'programado').length}
            </span>
          </div>
          <div>
            <span className="text-gray-600 dark:text-gray-400">Cumplidos:</span>
            <span className="ml-2 font-medium text-green-600">
              {turnos.filter(t => t.estado === 'cumplido').length}
            </span>
          </div>
          <div>
            <span className="text-gray-600 dark:text-gray-400">Ausencias:</span>
            <span className="ml-2 font-medium text-red-600">
              {turnos.filter(t => t.estado === 'ausente').length}
            </span>
          </div>
        </div>
      </div>
      </div>
    </Layout>
  )
}
