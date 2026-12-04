import { useEffect, useMemo, useState } from 'react'
import { Calculator, CalendarDays, DollarSign, Save, Users } from 'lucide-react'
import toast from 'react-hot-toast'
import Layout from '../../components/Layout'
import { nominaService } from '../../lib/nominaService'

const valoresIniciales = {
  nombre: 'Configuración de nómina',
  salario_base: 2500,
  hora_entrada: '08:00:00',
  hora_salida: '17:00:00',
  dias_laborales: 5,
  bono_puntualidad: 100,
  bono_asistencia: 100,
  descuento_tardanza: 25,
  descuento_ausencia: 100,
  activo: true,
}

export default function Nomina() {
  const [configuracion, setConfiguracion] = useState(valoresIniciales)
  const [mes, setMes] = useState('2026-11')
  const [nominas, setNominas] = useState([])
  const [loading, setLoading] = useState(true)
  const [guardando, setGuardando] = useState(false)
  const [calculando, setCalculando] = useState(false)

  useEffect(() => {
    cargarConfiguracion()
  }, [])

  const cargarConfiguracion = async () => {
    try {
      const data = await nominaService.obtenerConfiguracion()
      setConfiguracion(prev => ({ ...prev, ...data }))
    } catch (error) {
      toast.error('No se pudo cargar la configuración de nómina')
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  const actualizarCampo = (campo, valor) => {
    setConfiguracion(prev => ({ ...prev, [campo]: valor }))
  }

  const guardarConfiguracion = async (event) => {
    event.preventDefault()
    setGuardando(true)
    try {
      const data = await nominaService.guardarConfiguracion(configuracion)
      setConfiguracion(prev => ({ ...prev, ...data }))
      toast.success('Configuración de nómina guardada correctamente')
    } catch (error) {
      toast.error(error.message || 'Error al guardar la configuración')
      console.error(error)
    } finally {
      setGuardando(false)
    }
  }

  const calcularNomina = async () => {
    setCalculando(true)
    try {
      const [year, month] = mes.split('-').map(Number)
      const fechaInicio = `${mes}-01`
      const fechaFin = new Date(year, month, 0).toISOString().split('T')[0]
      const datos = await nominaService.obtenerDatos(fechaInicio, fechaFin)
      setNominas(nominaService.calcularNominas(datos, configuracion))
      toast.success('Nómina calculada correctamente')
    } catch (error) {
      toast.error(error.message || 'Error al calcular la nómina')
      console.error(error)
    } finally {
      setCalculando(false)
    }
  }

  const totales = useMemo(() => nominas.reduce((acc, nomina) => ({
    bruto: acc.bruto + nomina.salarioBase + nomina.totalBonos,
    descuentos: acc.descuentos + nomina.descuentos,
    neto: acc.neto + nomina.salarioNeto,
  }), { bruto: 0, descuentos: 0, neto: 0 }), [nominas])

  const moneda = (valor) => `Bs ${Number(valor || 0).toFixed(2)}`

  if (loading) {
    return (
      <Layout type="empleado">
        <div className="flex items-center justify-center h-64">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
        </div>
      </Layout>
    )
  }

  return (
    <Layout type="empleado">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Gestión de Nómina</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">
            Configura los parámetros y calcula la nómina mensual de los empleados
          </p>
        </div>

        <form onSubmit={guardarConfiguracion} className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center gap-2 mb-5">
            <DollarSign className="w-5 h-5 text-green-600 dark:text-green-400" />
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Configuración de nómina</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Campo label="Nombre de configuración">
              <input value={configuracion.nombre || ''} onChange={e => actualizarCampo('nombre', e.target.value)} className="input" />
            </Campo>
            <Campo label="Salario base (Bs)">
              <input type="number" min="0" step="0.01" value={configuracion.salario_base} onChange={e => actualizarCampo('salario_base', e.target.value)} className="input" />
            </Campo>
            <Campo label="Días laborales por semana">
              <input type="number" min="1" max="7" value={configuracion.dias_laborales} onChange={e => actualizarCampo('dias_laborales', e.target.value)} className="input" />
            </Campo>
            <Campo label="Hora de entrada">
              <input type="time" step="1" value={String(configuracion.hora_entrada || '').slice(0, 5)} onChange={e => actualizarCampo('hora_entrada', `${e.target.value}:00`)} className="input" />
            </Campo>
            <Campo label="Hora de salida">
              <input type="time" step="1" value={String(configuracion.hora_salida || '').slice(0, 5)} onChange={e => actualizarCampo('hora_salida', `${e.target.value}:00`)} className="input" />
            </Campo>
            <Campo label="Bono de puntualidad (Bs)">
              <input type="number" min="0" step="0.01" value={configuracion.bono_puntualidad} onChange={e => actualizarCampo('bono_puntualidad', e.target.value)} className="input" />
            </Campo>
            <Campo label="Bono de asistencia (Bs)">
              <input type="number" min="0" step="0.01" value={configuracion.bono_asistencia} onChange={e => actualizarCampo('bono_asistencia', e.target.value)} className="input" />
            </Campo>
            <Campo label="Descuento por tardanza (Bs)">
              <input type="number" min="0" step="0.01" value={configuracion.descuento_tardanza} onChange={e => actualizarCampo('descuento_tardanza', e.target.value)} className="input" />
            </Campo>
            <Campo label="Descuento por ausencia (Bs)">
              <input type="number" min="0" step="0.01" value={configuracion.descuento_ausencia} onChange={e => actualizarCampo('descuento_ausencia', e.target.value)} className="input" />
            </Campo>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 mt-5 pt-4 border-t border-gray-200 dark:border-gray-700">
            <label className="inline-flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
              <input type="checkbox" checked={Boolean(configuracion.activo)} onChange={e => actualizarCampo('activo', e.target.checked)} className="h-4 w-4 accent-blue-600" />
              Configuración activa
            </label>
            <button type="submit" disabled={guardando} className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50">
              <Save className="w-4 h-4" />
              {guardando ? 'Guardando...' : 'Guardar configuración'}
            </button>
          </div>
        </form>

        <section className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5">
            <div>
              <div className="flex items-center gap-2">
                <Calculator className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <h2 className="text-xl font-semibold text-gray-900 dark:text-white">Cálculo mensual</h2>
              </div>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Considera bonos, tardanzas y ausencias registradas.</p>
            </div>
            <div className="flex items-end gap-3">
              <label className="text-sm text-gray-700 dark:text-gray-300">
                Mes
                <input type="month" value={mes} onChange={e => setMes(e.target.value)} className="input mt-1" />
              </label>
              <button type="button" onClick={calcularNomina} disabled={calculando} className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50">
                <Calculator className="w-4 h-4" />
                {calculando ? 'Calculando...' : 'Calcular nómina'}
              </button>
            </div>
          </div>

          {nominas.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
                <Resumen label="Total bruto" valor={moneda(totales.bruto)} color="text-blue-600 dark:text-blue-400" />
                <Resumen label="Descuentos" valor={moneda(totales.descuentos)} color="text-red-600 dark:text-red-400" />
                <Resumen label="Total neto" valor={moneda(totales.neto)} color="text-green-600 dark:text-green-400" />
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="border-b border-gray-200 dark:border-gray-700">
                    <tr className="text-left text-gray-500 dark:text-gray-400">
                      <th className="py-3 pr-4">Empleado</th>
                      <th className="py-3 px-4">Días trabajados</th>
                      <th className="py-3 px-4">Tardanzas</th>
                      <th className="py-3 px-4">Ausencias</th>
                      <th className="py-3 px-4">Bonos</th>
                      <th className="py-3 px-4">Descuentos</th>
                      <th className="py-3 pl-4 text-right">Neto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                    {nominas.map(nomina => (
                      <tr key={nomina.id_empleado} className="text-gray-700 dark:text-gray-200">
                        <td className="py-3 pr-4 font-medium">{nomina.nombre}</td>
                        <td className="py-3 px-4">{nomina.diasTrabajados}</td>
                        <td className="py-3 px-4">{nomina.tardanzas}</td>
                        <td className="py-3 px-4">{nomina.ausencias}</td>
                        <td className="py-3 px-4 text-green-600 dark:text-green-400">{moneda(nomina.totalBonos)}</td>
                        <td className="py-3 px-4 text-red-600 dark:text-red-400">{moneda(nomina.descuentos)}</td>
                        <td className="py-3 pl-4 text-right font-bold text-blue-600 dark:text-blue-400">{moneda(nomina.salarioNeto)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          ) : (
            <div className="text-center py-10 border border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
              <Users className="w-10 h-10 mx-auto mb-3 text-gray-400" />
              <p className="font-medium text-gray-900 dark:text-white">Aún no hay un cálculo generado</p>
              <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">Selecciona el mes y pulsa “Calcular nómina”.</p>
            </div>
          )}
        </section>
      </div>
    </Layout>
  )
}

function Campo({ label, children }) {
  return (
    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
      {label}
      {children}
    </label>
  )
}

function Resumen({ label, valor, color }) {
  return (
    <div className="rounded-lg bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-700 p-4">
      <p className="text-sm text-gray-600 dark:text-gray-400">{label}</p>
      <p className={`text-xl font-bold mt-1 ${color}`}>{valor}</p>
    </div>
  )
}
