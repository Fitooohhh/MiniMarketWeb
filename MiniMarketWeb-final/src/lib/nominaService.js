import { supabase } from './supabase'

const configuracionPorDefecto = {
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

class NominaService {
  async obtenerConfiguracion() {
    const { data, error } = await supabase
      .from('nomina_configuracion')
      .select('*')
      .order('id_config', { ascending: true })
      .limit(1)
      .maybeSingle()

    if (error) throw error
    return data || configuracionPorDefecto
  }

  async guardarConfiguracion(configuracion) {
    const existente = await this.obtenerConfiguracion()
    const payload = {
      nombre: configuracion.nombre || configuracionPorDefecto.nombre,
      salario_base: Number(configuracion.salario_base),
      hora_entrada: configuracion.hora_entrada,
      hora_salida: configuracion.hora_salida,
      dias_laborales: Number(configuracion.dias_laborales),
      bono_puntualidad: Number(configuracion.bono_puntualidad),
      bono_asistencia: Number(configuracion.bono_asistencia),
      descuento_tardanza: Number(configuracion.descuento_tardanza),
      descuento_ausencia: Number(configuracion.descuento_ausencia),
      activo: Boolean(configuracion.activo),
    }

    let query
    if (existente?.id_config) {
      query = supabase
        .from('nomina_configuracion')
        .update(payload)
        .eq('id_config', existente.id_config)
    } else {
      query = supabase.from('nomina_configuracion').insert([payload])
    }

    const { data, error } = await query.select().single()
    if (error) throw error
    return data
  }

  async obtenerDatos(fechaInicio, fechaFin) {
    const [empleadosResult, asistenciasResult, turnosResult] = await Promise.all([
      supabase
        .from('empleado')
        .select('id_empleado, nombre, rol, tipo_cargo, fecha_ingreso')
        .order('nombre', { ascending: true }),
      supabase
        .from('asistencia')
        .select('id_empleado, fecha, hora_entrada, hora_salida')
        .gte('fecha', fechaInicio)
        .lte('fecha', fechaFin),
      supabase
        .from('turno_programacion')
        .select(`
          id_turno,
          id_empleado,
          fecha,
          estado,
          tipo_turno:turno_tipo(hora_inicio, hora_fin)
        `)
        .gte('fecha', fechaInicio)
        .lte('fecha', fechaFin),
    ])

    if (empleadosResult.error) throw empleadosResult.error
    if (asistenciasResult.error) throw asistenciasResult.error
    if (turnosResult.error) throw turnosResult.error

    return {
      empleados: empleadosResult.data || [],
      asistencias: asistenciasResult.data || [],
      turnos: turnosResult.data || [],
    }
  }

  calcularNominas({ empleados, asistencias, turnos }, configuracion) {
    const horaBase = convertirHoraAMinutos(configuracion.hora_entrada)

    return empleados.map((empleado) => {
      const asistenciasEmpleado = asistencias.filter(a => a.id_empleado === empleado.id_empleado)
      const turnosEmpleado = turnos.filter(t => t.id_empleado === empleado.id_empleado)
      const diasTrabajados = asistenciasEmpleado.filter(a => a.hora_entrada).length
      const tardanzas = asistenciasEmpleado.filter((asistencia) => {
        if (!asistencia.hora_entrada || horaBase === null) return false
        return convertirHoraAMinutos(asistencia.hora_entrada) > horaBase
      }).length
      const ausencias = turnosEmpleado.filter(turno => turno.estado === 'ausente').length
      const bonoPuntualidad = tardanzas === 0 && diasTrabajados > 0
        ? Number(configuracion.bono_puntualidad || 0)
        : 0
      const bonoAsistencia = turnosEmpleado.length > 0 && ausencias === 0
        ? Number(configuracion.bono_asistencia || 0)
        : 0
      const descuentos =
        tardanzas * Number(configuracion.descuento_tardanza || 0) +
        ausencias * Number(configuracion.descuento_ausencia || 0)
      const salarioBase = Number(configuracion.salario_base || 0)
      const totalBonos = bonoPuntualidad + bonoAsistencia
      const salarioNeto = salarioBase + totalBonos - descuentos

      return {
        ...empleado,
        salarioBase,
        diasTrabajados,
        tardanzas,
        ausencias,
        bonoPuntualidad,
        bonoAsistencia,
        totalBonos,
        descuentos,
        salarioNeto,
      }
    })
  }
}

function convertirHoraAMinutos(valor) {
  if (!valor) return null
  const coincidencia = String(valor).match(/(\d{1,2}):(\d{2})/)
  if (!coincidencia) return null
  return Number(coincidencia[1]) * 60 + Number(coincidencia[2])
}

export const nominaService = new NominaService()
